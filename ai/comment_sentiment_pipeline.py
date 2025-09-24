"""
S3 댓글 데이터 -> 감성분석 -> MySQL 저장 파이프라인
"""

import os
import json
import pandas as pd
import mysql.connector
from datetime import datetime, date
from dotenv import load_dotenv
from transformers import AutoTokenizer, AutoModelForSequenceClassification, pipeline
from s3_connector import S3Connector
from mysql_connector import MySQLConnector, DatabaseManager

# .env 파일 로드
load_dotenv()

class CommentSentimentPipeline:
    def __init__(self):
        self.s3_connector = S3Connector()
        self.sentiment_model = None
        
        # MySQL 커넥터 사용 (싱글톤 패턴)
        self.db_manager = DatabaseManager()
        # MySQL 커넥터 사용 (싱글톤 패턴)
        try:
            self.db_manager = DatabaseManager()
            self.mysql_connector = self.db_manager.get_connector()
            print(f"Database initialized: {self.mysql_connector.get_db_type().upper()}")
        except Exception as e:
            print(f"ERROR: Database initialization failed: {e}")
            self.db_manager = None
            self.mysql_connector = None
            raise

    def setup_sentiment_model(self):
        """감성분석 모델 로드"""
        print("Loading sentiment analysis model...")
        try:
            model_path = "./checkpoint-18000"
            tokenizer = AutoTokenizer.from_pretrained("beomi/kcbert-base")
            model = AutoModelForSequenceClassification.from_pretrained(model_path)

            self.sentiment_model = pipeline(
                "text-classification",
                model=model,
                tokenizer=tokenizer
            )
            print("SUCCESS: Sentiment model loaded")
            return True
        except Exception as e:
            print(f"ERROR: Loading sentiment model - {e}")
            return False

    def setup_mysql_database(self):
        """MySQL 데이터베이스 연결"""
        print("Connecting to MySQL database...")
        try:
            self.mysql_connector = self.db_manager.get_connector()
            return True
        except Exception as e:
            print("Note: Using SQLite as fallback")
            # SQLite를 fallback으로 사용
            return self.mysql_connector.setup_sqlite_fallback(
                db_path=os.getenv('SQLITE_DB_PATH', './comment_insights.db'),
                ddl="""
                CREATE TABLE IF NOT EXISTS content_comment_insight (
                    content_comment_insight_id INTEGER PRIMARY KEY AUTOINCREMENT,
                    content_id INTEGER NOT NULL,
                    positive_comment_json TEXT NULL,
                    negative_comment_json TEXT NULL,
                    like_score DECIMAL(5,2) NULL,
                    summary_text TEXT NULL,
                    keywords_json TEXT NULL,
                    model_version VARCHAR(64) NULL,
                    snapshot_date DATE NOT NULL,
                    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            """
            )

    def get_content_info(self, content_id):
        """
        특정 컨텐츠 ID로 published_at, platform_type_id, created_at를 조회
        
        Args:
            content_id (int): 조회할 컨텐츠 ID
        
        Returns:
            dict: {'published_at': datetime, 'platform_type_id': str, 'created_at': date} 또는 None
        """
        try:
            query = """
            SELECT published_at, platform_type_id, created_at
            FROM content 
            WHERE content_id = %s
            """
            
            result = self.db_manager.execute(query, (content_id,), fetch=True)
            
            if result:
                content_info = {
                    'published_at': result[0],
                    'platform_type_id': result[1],
                    'created_at': result[2]
                }
                print(f"Content ID {content_id} found:")
                print(f"  - Published at: {content_info['published_at']}")
                print(f"  - Platform type: {content_info['platform_type_id']}")
                print(f"  - Created date: {content_info['created_at']}")
                return content_info
            else:
                print(f"Content ID {content_id} not found")
                return None
                
        except Exception as e:
            print(f"ERROR: Failed to query content - {e}")
            return None

    def get_content_batch(self, batch_size=10, offset=0):
        """
        DB에서 content 데이터를 배치 단위로 조회
        
        Args:
            batch_size (int): 한 번에 가져올 content 수
            offset (int): 시작 위치
        
        Returns:
            list: content 정보 리스트
        """
        try:
            query = """
            SELECT content_id, published_at, platform_type_id, snapshot_date
            FROM content 
            ORDER BY content_id 
            LIMIT %s OFFSET %s
            """
            
            results = self.db_manager.execute(query, (batch_size, offset), fetchall=True)
            
            if results:
                content_list = []
                for row in results:
                    content_info = {
                        'content_id': row[0],
                        'published_at': row[1],
                        'platform_type_id': row[2],
                        'snapshot_date': row[3]
                    }
                    content_list.append(content_info)
                
                print(f"Retrieved {len(content_list)} contents (offset: {offset})")
                return content_list
            else:
                print(f"No more contents found at offset {offset}")
                return []
                
        except Exception as e:
            print(f"ERROR: Failed to get content batch - {e}")
            return []

    def get_total_content_count(self):
        """전체 content 수 조회"""
        try:
            query = "SELECT COUNT(*) FROM content"
            result = self.db_manager.execute(query, fetch=True)
            
            total_count = result[0] if result else 0
            print(f"Total content count: {total_count}")
            return total_count
            
        except Exception as e:
            print(f"ERROR: Failed to get total content count - {e}")
            return 0

    def load_s3_comment_data(self, content_id, platform_type, data_created_at):
        """S3에서 특정 컨텐츠의 댓글 데이터 로드"""
        print(f"Loading S3 comment data for content_id: {content_id}, platform: {platform_type}")
        
        try:
            # S3 버킷과 경로 설정
            bucket_name = os.getenv('S3_BUCKET_NAME', 'your-bucket-name')
            
            # 날짜 범위 설정 (data_created_at부터 오늘까지)
            from datetime import datetime, timedelta
            
            if isinstance(data_created_at, str):
                start_date = datetime.strptime(data_created_at, '%Y-%m-%d').date()
            elif isinstance(data_created_at, datetime):
                start_date = data_created_at.date()
            else:
                start_date = data_created_at
                
            end_date = datetime.now().date()
            
            print(f"Searching S3 from {start_date} to {end_date}")
            
            all_comments_data = []
            
            # 날짜별로 S3에서 댓글 데이터 수집
            current_date = start_date
            while current_date <= end_date:
                # S3 경로 패턴: raw_data/{platform}/comment/yyyy/MM/dd
                year = current_date.strftime('%Y')
                month = current_date.strftime('%m')
                day = current_date.strftime('%d')
                
                s3_prefix = f"raw_data/{platform_type.lower()}/comment/{year}/{month}/{day}/"
                
                print(f"Searching in: {s3_prefix}")
                
                # 해당 날짜의 파일 목록 조회
                objects = self.s3_connector.list_objects(bucket_name, s3_prefix)
                
                for obj_key in objects:
                    # 파일명 패턴: content_{content_id}_1758549426874.json
                    if obj_key.endswith('.json') and f"content_{content_id}_" in obj_key:
                        try:
                            print(f"Found matching file: {obj_key}")
                            
                            # 로컬 임시 파일로 다운로드
                            local_temp_file = f"temp_{content_id}_{current_date.strftime('%Y%m%d')}.json"
                            
                            if self.s3_connector.download_file(bucket_name, obj_key, local_temp_file):
                                # JSON 파일 읽기
                                with open(local_temp_file, 'r', encoding='utf-8') as f:
                                    daily_data = json.load(f)
                                
                                # 데이터 구조에 따라 처리
                                if isinstance(daily_data, list):
                                    for item in daily_data:
                                        if item.get('contentId') == content_id:
                                            all_comments_data.append(item)
                                elif daily_data.get('contentId') == content_id:
                                    all_comments_data.append(daily_data)
                                else:
                                    # 파일 전체가 해당 content의 데이터라고 가정
                                    all_comments_data.append(daily_data)
                                
                                # 임시 파일 삭제
                                if os.path.exists(local_temp_file):
                                    os.remove(local_temp_file)
                                
                        except Exception as e:
                            print(f"Error processing {obj_key}: {e}")
                            continue
                
                # 다음 날짜로
                current_date += timedelta(days=1)
            
            print(f"SUCCESS: Loaded {len(all_comments_data)} comment data items for content_id {content_id}")
            return all_comments_data
            
        except Exception as e:
            print(f"ERROR: Loading S3 comment data - {e}")
            return []
    
    def merge_content_data(self, content_data_list):
        """
        같은 contentId의 여러 날짜 데이터를 하나로 합치기
        
        Args:
            content_data_list (list): S3에서 받아온 여러 날짜의 데이터 리스트
        
        Returns:
            dict: 합쳐진 단일 content 데이터
        """
        if not content_data_list:
            return None
        
        # 첫 번째 데이터를 기준으로 시작
        merged_data = content_data_list[0].copy()
        merged_comments = []
        total_comments_count = 0
        
        print(f"Merging {len(content_data_list)} data items for content_id: {merged_data.get('contentId')}")
        
        # 모든 데이터의 comments를 합치기
        for data in content_data_list:
            if 'comments' in data and isinstance(data['comments'], list):
                merged_comments.extend(data['comments'])
                total_comments_count += data.get('commentsCount', 0)
                print(f"  Added {len(data['comments'])} comments from {data.get('crawledAt', 'unknown date')}")
        
        # 중복 댓글 제거 (externalCommentId 기준)
        unique_comments = []
        seen_comment_ids = set()
        
        for comment in merged_comments:
            comment_id = comment.get('externalCommentId')
            if comment_id and comment_id not in seen_comment_ids:
                unique_comments.append(comment)
                seen_comment_ids.add(comment_id)
            elif not comment_id:
                # externalCommentId가 없는 경우 일단 포함 (나중에 다른 방식으로 중복 체크 가능)
                unique_comments.append(comment)
        
        # 합쳐진 데이터 업데이트
        merged_data['comments'] = unique_comments
        merged_data['commentsCount'] = len(unique_comments)
        
        print(f"  Total comments before dedup: {len(merged_comments)}")
        print(f"  Total unique comments: {len(unique_comments)}")
        print(f"  Original commentsCount sum: {total_comments_count}")
        print(f"  Final commentsCount: {len(unique_comments)}")
        
        return merged_data

    def load_sample_comment_data(self):
        """S3 댓글 데이터 형식의 샘플 데이터"""
        print("Loading sample comment data...")

        sample_data = [
            {
                "contentId": 76,
                "platformAccountId": 109,
                "contentUrl": "https://www.instagram.com/p/DMohJuePSL4/",
                "commentsCount": 5,
                "comments": [
                    {
                        "accountNickname": "user1",
                        "externalCommentId": "123456",
                        "text": "오 완전 유용할거같아용! 대박이네요",
                        "likesCount": 25,
                        "publishedAt": "2025-07-28T01:41:12.000Z"
                    },
                    {
                        "accountNickname": "user2",
                        "externalCommentId": "123457",
                        "text": "이거 진짜 별로네요. 실망이에요",
                        "likesCount": 15,
                        "publishedAt": "2025-07-28T02:41:12.000Z"
                    },
                    {
                        "accountNickname": "user3",
                        "externalCommentId": "123458",
                        "text": "최고의 콘텐츠! 정말 감사합니다",
                        "likesCount": 45,
                        "publishedAt": "2025-07-28T03:41:12.000Z"
                    },
                    {
                        "accountNickname": "user4",
                        "externalCommentId": "123459",
                        "text": "너무 지루해요. 시간 낭비였네요",
                        "likesCount": 8,
                        "publishedAt": "2025-07-28T04:41:12.000Z"
                    },
                    {
                        "accountNickname": "user5",
                        "externalCommentId": "123460",
                        "text": "좋은 정보 감사해요! 도움이 많이 됐어요",
                        "likesCount": 32,
                        "publishedAt": "2025-07-28T05:41:12.000Z"
                    }
                ],
                "crawledAt": "2025-09-21T11:35:01.609756900Z"
            },
            {
                "contentId": 77,
                "platformAccountId": 110,
                "contentUrl": "https://www.instagram.com/p/XYZ123/",
                "commentsCount": 4,
                "comments": [
                    {
                        "accountNickname": "user6",
                        "externalCommentId": "223456",
                        "text": "완전 실망스러워요. 기대했는데",
                        "likesCount": 12,
                        "publishedAt": "2025-07-29T01:41:12.000Z"
                    },
                    {
                        "accountNickname": "user7",
                        "externalCommentId": "223457",
                        "text": "와! 정말 멋져요. 최고입니다",
                        "likesCount": 28,
                        "publishedAt": "2025-07-29T02:41:12.000Z"
                    },
                    {
                        "accountNickname": "user8",
                        "externalCommentId": "223458",
                        "text": "그냥 그래요. 평범한 수준",
                        "likesCount": 5,
                        "publishedAt": "2025-07-29T03:41:12.000Z"
                    },
                    {
                        "accountNickname": "user9",
                        "externalCommentId": "223459",
                        "text": "정말 도움이 되는 내용이네요! 감사합니다",
                        "likesCount": 41,
                        "publishedAt": "2025-07-29T04:41:12.000Z"
                    }
                ],
                "crawledAt": "2025-09-21T12:35:01.609756900Z"
            }
        ]

        print(f"SUCCESS: Loaded {len(sample_data)} content items")
        return sample_data

    def analyze_comments_sentiment(self, comments):
        """댓글 리스트의 감성분석"""
        results = []

        for comment in comments:
            try:
                text = comment['text']
                result = self.sentiment_model(text)

                label = result[0]['label']
                confidence = result[0]['score']

                sentiment = "positive" if label == 'LABEL_1' or label == '1' else "negative"

                comment_result = {
                    **comment,  # 기존 댓글 정보 포함
                    'sentiment': sentiment,
                    'confidence': confidence
                }

                results.append(comment_result)

            except Exception as e:
                print(f"Error analyzing comment: {comment.get('text', '')[:50]}... - {e}")
                results.append({
                    **comment,
                    'sentiment': 'unknown',
                    'confidence': 0.0
                })

        return results

    def process_content_insights(self, content_data):
        """컨텐츠별 인사이트 생성"""
        content_id = content_data['contentId']
        comments = content_data['comments']

        print(f"Processing content {content_id} with {len(comments)} comments...")

        # 1. 감성분석 수행
        analyzed_comments = self.analyze_comments_sentiment(comments)

        # 2. 긍정/부정별로 분리
        positive_comments = [c for c in analyzed_comments if c['sentiment'] == 'positive']
        negative_comments = [c for c in analyzed_comments if c['sentiment'] == 'negative']

        # 3. 좋아요 수 기준으로 상위 3개 선별
        positive_top3 = sorted(positive_comments, key=lambda x: x['likesCount'], reverse=True)[:3]
        negative_top3 = sorted(negative_comments, key=lambda x: x['likesCount'], reverse=True)[:3]

        # 4. 호감도 점수 계산 (-100~100)
        if len(analyzed_comments) > 0:
            positive_ratio = len(positive_comments) / len(analyzed_comments)
            like_score = (positive_ratio - 0.5) * 200  # -100~100 범위로 변환
        else:
            like_score = 0.0

        # 5. 키워드 추출 (간단한 빈도 기반)
        all_texts = [c['text'] for c in analyzed_comments]
        keywords = self.extract_keywords(all_texts)

        # 6. 요약 텍스트 생성
        summary = self.generate_summary(positive_comments, negative_comments, like_score)

        insight = {
            'content_id': content_id,
            'positive_comment_json': json.dumps(positive_top3, ensure_ascii=False) if positive_top3 else None,
            'negative_comment_json': json.dumps(negative_top3, ensure_ascii=False) if negative_top3 else None,
            'like_score': round(like_score, 2),
            'summary_text': None,
            'keywords_json': None,
            'model_version': 'checkpoint-18000',
            'snapshot_date': date.today()
        }

        print(f"  Generated insight: {len(positive_top3)} positive, {len(negative_top3)} negative, score: {like_score:.2f}")

        return insight

    def extract_keywords(self, texts):
        """간단한 키워드 추출 (빈도 기반)"""
        # 한글 키워드 추출을 위한 간단한 로직
        keywords = []

        # 긍정/부정 키워드 사전
        positive_keywords = ['좋', '최고', '감사', '도움', '유용', '대박', '멋져', '훌륭']
        negative_keywords = ['별로', '실망', '지루', '최악', '안좋', '시간낭비']

        all_text = ' '.join(texts)

        for keyword in positive_keywords + negative_keywords:
            if keyword in all_text:
                sentiment_type = 'positive' if keyword in positive_keywords else 'negative'
                keywords.append({
                    'keyword': keyword,
                    'type': sentiment_type
                })

        return keywords[:10]  # 상위 10개만

    def generate_summary(self, positive_comments, negative_comments, like_score):
        """요약 텍스트 생성"""
        total_comments = len(positive_comments) + len(negative_comments)

        if total_comments == 0:
            return "댓글이 없습니다."

        pos_ratio = len(positive_comments) / total_comments * 100
        neg_ratio = len(negative_comments) / total_comments * 100

        if like_score > 50:
            overall = "매우 긍정적"
        elif like_score > 0:
            overall = "긍정적"
        elif like_score > -50:
            overall = "부정적"
        else:
            overall = "매우 부정적"

        summary = f"전체 {total_comments}개 댓글 중 긍정 {len(positive_comments)}개({pos_ratio:.1f}%), 부정 {len(negative_comments)}개({neg_ratio:.1f}%). 전반적으로 {overall}인 반응을 보임."

        return summary

    def save_to_database(self, insights):
        """데이터베이스에 인사이트 저장"""
        print(f"Saving {len(insights)} insights to {self.mysql_connector.get_db_type().upper()} database...")
        
        try:
            # 기존 데이터 삭제 (테스트용)
            self.db_manager.execute("DELETE FROM content_comment_insight")
            
            # 배치 삽입을 위한 데이터 준비
            insert_data = []
            for insight in insights:
                # JSON 데이터 직렬화
                positive_json = json.dumps(insight.get('positive_comment_json', []), ensure_ascii=False)
                negative_json = json.dumps(insight.get('negative_comment_json', []), ensure_ascii=False)
                keywords_json = json.dumps(insight.get('keywords_json', []), ensure_ascii=False)
                
                insert_data.append((
                    insight['content_id'],
                    positive_json,
                    negative_json,
                    insight.get('like_score', 0.0),
                    insight.get('summary_text', ''),
                    keywords_json,
                    insight.get('model_version', 'v1.0'),
                    insight.get('snapshot_date', datetime.now().strftime('%Y-%m-%d %H:%M:%S'))
                ))
            
            # 배치 삽입
            if self.mysql_connector.get_db_type() == 'mysql':
                insert_sql = """
                    INSERT INTO content_comment_insight
                    (content_id, positive_comment_json, negative_comment_json,
                    like_score, summary_text, keywords_json, model_version, snapshot_date)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """
            else:  # SQLite
                insert_sql = """
                    INSERT INTO content_comment_insight
                    (content_id, positive_comment_json, negative_comment_json,
                    like_score, summary_text, keywords_json, model_version, snapshot_date)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """
            
            # 배치 실행
            self.db_manager.execute_many(insert_sql, insert_data)
            
            print(f"SUCCESS: Saved {len(insights)} insights to database")
            return True
            
        except Exception as e:
            print(f"ERROR: Saving to database - {e}")
            return False
    
    def display_results(self, insights):
        """결과 출력"""
        print("\n" + "=" * 70)
        print("COMMENT SENTIMENT ANALYSIS INSIGHTS")
        print("=" * 70)

        for insight in insights:
            print(f"\nContent ID: {insight['content_id']}")
            print(f"Like Score: {insight['like_score']}")
            print(f"Summary: {insight['summary_text']}")

            # 긍정 댓글 상위 3개
            if insight['positive_comment_json']:
                positive_comments = json.loads(insight['positive_comment_json'])
                print(f"\nTop Positive Comments ({len(positive_comments)}):")
                for i, comment in enumerate(positive_comments, 1):
                    print(f"  {i}. {comment['text']} (likes: {comment['likesCount']})")

            # 부정 댓글 상위 3개
            if insight['negative_comment_json']:
                negative_comments = json.loads(insight['negative_comment_json'])
                print(f"\nTop Negative Comments ({len(negative_comments)}):")
                for i, comment in enumerate(negative_comments, 1):
                    print(f"  {i}. {comment['text']} (likes: {comment['likesCount']})")

            print("-" * 70)
        
    def run_sample_pipeline(self):
        """전체 파이프라인 실행"""
        print("=" * 70)
        print("COMMENT SENTIMENT ANALYSIS PIPELINE")
        print("=" * 70)

        # 1. 데이터 로드 (샘플 데이터 사용)
        content_data_list = self.load_sample_comment_data()

        # 2. 각 컨텐츠별 인사이트 생성
        insights = []
        for content_data in content_data_list:
            insight = self.process_content_insights(content_data)
            insights.append(insight)

        # 3. 결과 출력
        self.display_results(insights)

        # 4. 데이터베이스 저장
        success = self.save_to_database(insights)

        return success
    
    def run_pipeline(self, content_id=None, use_sample_data=False):
        """전체 파이프라인 실행"""
        print("=" * 70)
        print("COMMENT SENTIMENT ANALYSIS PIPELINE")
        print("=" * 70)
        content_data = None
        print(f"Loading real data for content_id: {content_id}")
        
        try:
            # 컨텐츠 정보 조회
            content_info = self.get_content_info(content_id)
            if not content_info:
                print(f"Content {content_id} not found in database")
                return False
            
            platform_type_id = content_info['platform_type_id']
            snapshot_date = content_info['created_at']
            
            # platform_type_id를 소문자로 변환
            platform_type = platform_type_id.lower()
            
            # S3에서 댓글 데이터 로드 (snapshot_date부터 오늘까지)
            s3_comment_data = self.load_s3_comment_data(
                content_id, 
                platform_type,
                snapshot_date
            )
            
            if not s3_comment_data:
                print(f"No comment data found for content_id {content_id}")
                return False
            
            # 여러 날짜의 데이터를 하나로 합치기
            content_data = self.merge_content_data(s3_comment_data)
            
            if not content_data:
                print(f"Failed to merge comment data for content_id {content_id}")
                return False
                        
        except Exception as e:
            print(f"Error loading real data: {e}")
            print("Falling back to sample data...")
        
        if content_data:
            insight = self.process_content_insights(content_data)
            self.display_results([insight])
            success = self.save_to_database([insight])
            return success
        
        return False
    
    def run_batch_pipeline(self, batch_size=10, max_contents=None, start_offset=0):
        """
        모든 content에 대해 배치 단위로 파이프라인 실행
        
        Args:
            batch_size (int): 한 번에 처리할 content 수
            max_contents (int): 최대 처리할 content 수 (None이면 전체)
            start_offset (int): 시작 오프셋
        
        Returns:
            dict: 처리 결과 통계
        """
        print("=" * 70)
        print("BATCH COMMENT SENTIMENT ANALYSIS PIPELINE")
        print("=" * 70)
        
        # 전체 content 수 조회
        total_count = self.get_total_content_count()
        if total_count == 0:
            print("No contents found in database")
            return {'success': False, 'processed': 0, 'failed': 0}
        
        # 처리할 최대 개수 설정
        if max_contents:
            total_to_process = min(max_contents, total_count - start_offset)
        else:
            total_to_process = total_count - start_offset
        
        print(f"Processing {total_to_process} contents in batches of {batch_size}")
        print(f"Starting from offset: {start_offset}")
        
        # 처리 결과 통계
        stats = {
            'total_processed': 0,
            'successful': 0,
            'failed': 0,
            'failed_content_ids': []
        }
        
        current_offset = start_offset
        processed_count = 0
        
        while processed_count < total_to_process:
            # 현재 배치 크기 계산
            current_batch_size = min(batch_size, total_to_process - processed_count)
            
            print(f"\n--- Processing batch: offset {current_offset}, size {current_batch_size} ---")
            
            # 배치 데이터 조회
            content_batch = self.get_content_batch(current_batch_size, current_offset)
            
            if not content_batch:
                print("No more contents to process")
                break
            
            # 각 content에 대해 파이프라인 실행
            for content_info in content_batch:
                content_id = content_info['content_id']
                
                try:
                    print(f"\nProcessing content_id: {content_id}")
                    
                    # 개별 content에 대해 파이프라인 실행
                    success = self.run_pipeline(content_id=content_id)
                    
                    if success:
                        stats['successful'] += 1
                        print(f"✅ Content {content_id} processed successfully")
                    else:
                        stats['failed'] += 1
                        stats['failed_content_ids'].append(content_id)
                        print(f"❌ Content {content_id} processing failed")
                    
                    stats['total_processed'] += 1
                    processed_count += 1
                    
                    # 진행률 출력
                    progress = (processed_count / total_to_process) * 100
                    print(f"Progress: {processed_count}/{total_to_process} ({progress:.1f}%)")
                    
                except Exception as e:
                    print(f"ERROR: Processing content {content_id} - {e}")
                    stats['failed'] += 1
                    stats['failed_content_ids'].append(content_id)
                    stats['total_processed'] += 1
                    processed_count += 1
            
            # 다음 배치로 이동
            current_offset += current_batch_size
            
            # 배치 간 잠시 대기 (선택사항)
            # time.sleep(1)
        
        # 최종 결과 출력
        print("\n" + "=" * 70)
        print("BATCH PROCESSING COMPLETED")
        print("=" * 70)
        print(f"Total processed: {stats['total_processed']}")
        print(f"Successful: {stats['successful']}")
        print(f"Failed: {stats['failed']}")
        
        if stats['failed_content_ids']:
            print(f"Failed content IDs: {stats['failed_content_ids']}")
        
        success_rate = (stats['successful'] / stats['total_processed']) * 100 if stats['total_processed'] > 0 else 0
        print(f"Success rate: {success_rate:.1f}%")
        print("=" * 70)
        
        return {
            'success': stats['failed'] == 0,
            'processed': stats['total_processed'],
            'successful': stats['successful'],
            'failed': stats['failed'],
            'failed_content_ids': stats['failed_content_ids']
        }

    def cleanup(self):
        """리소스 정리"""
        if self.mysql_connector:
            self.mysql_connector.close()
        print("Pipeline cleanup completed")

def main():
    """메인 실행 함수"""
    pipeline = CommentSentimentPipeline()

    try:
        # 1. 감성분석 모델 설정
        if not pipeline.setup_sentiment_model():
            return

        # 2. 데이터베이스 설정
        if not pipeline.setup_mysql_database():
            return

        # 3. 파이프라인 실행
        # 옵션 1: 샘플 데이터로 테스트
        # success = pipeline.run_pipeline(use_sample_data=True)
        
        # 옵션 2: 특정 컨텐츠 ID로 테스트
        # success = pipeline.run_pipeline(content_id=76)
        
        # 옵션 3: 모든 컨텐츠에 대해 배치 처리
        result = pipeline.run_batch_pipeline(
            batch_size=5,      # 한 번에 5개씩 처리
            max_contents=20,   # 최대 20개까지만 처리 (테스트용, None이면 전체)
            start_offset=0     # 첫 번째부터 시작
        )

        if result['success']:
            print("\n" + "=" * 70)
            print("✅ PIPELINE COMPLETED SUCCESSFULLY!")
            print("✅ Comment insights saved to database")
            print("=" * 70)
        else:
            print("\n❌ PIPELINE FAILED!")

    except Exception as e:
        print(f"Pipeline error: {e}")
    finally:
        pipeline.cleanup()

if __name__ == "__main__":
    main()