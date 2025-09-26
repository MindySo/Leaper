"""
S3 오늘치 댓글 데이터 우선 -> content 정보 조회 -> 전체 기간 댓글 수집 -> 감성분석 -> MySQL 저장 파이프라인
"""

import os
import json
from datetime import datetime, date, timedelta
from dotenv import load_dotenv
from transformers import AutoTokenizer, AutoModelForSequenceClassification, pipeline
from s3_connector import S3Connector
from mysql_connector import MySQLConnector, DatabaseManager

# .env 파일 로드
load_dotenv()

class OptimizedCommentSentimentPipeline:
    def __init__(self):
        self.s3_connector = S3Connector()
        self.sentiment_model = None
        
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
            model_path = "./checkpoint-800"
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

    def get_today_comment_files(self, platform, target_date=None):
        """
        오늘(또는 지정된 날짜) S3에 수집된 댓글 파일 목록과 content_id, platform_account_id 추출
        
        Args:
            target_date (date): 조회할 날짜 (None이면 오늘)
        
        Returns:
            dict: {content_id: {'files': [file_paths], 'platform_account_id': account_id}} 형태
        """
        if target_date is None:
            target_date = datetime.now().date()
            
        print(f"🔍 Scanning S3 for comment files on {target_date}")
        
        try:
            bucket_name = os.getenv('S3_BUCKET_NAME', 'your-bucket-name')
            
            # 날짜별 S3 경로 패턴: raw_data/{platform}/comment/yyyy/MM/dd
            year = target_date.strftime('%Y')
            month = target_date.strftime('%m')
            day = target_date.strftime('%d')
            
            content_files = {}

            s3_prefix = f"raw_data/{platform}/comment/{year}/{month}/{day}/"
            
            print(f"🔍 Searching in: {s3_prefix}")
            
            # 해당 날짜의 파일 목록 조회
            objects = self.s3_connector.list_objects(bucket_name, s3_prefix)

            for obj_key in objects:
                if obj_key.endswith('.json'):
                    try:
                        # 파일 내용을 읽어서 contentId와 platformAccountId 추출
                        local_temp_file = f"temp_read_{target_date.strftime('%Y%m%d')}_{hash(obj_key)}.json"
                        
                        if self.s3_connector.download_file(bucket_name, obj_key, local_temp_file):
                            try:
                                with open(local_temp_file, 'r', encoding='utf-8') as f:
                                    file_data = json.load(f)
                                
                                # JSON 구조에 따라 contentId와 platformAccountId 추출
                                if isinstance(file_data, dict):
                                    content_id = file_data.get('contentId')
                                    platform_account_id = file_data.get('platformAccountId')
                                    
                                    if content_id:
                                        if content_id not in content_files:
                                            content_files[content_id] = {
                                                'files': [],
                                                'platform_account_id': platform_account_id
                                            }
                                        
                                        content_files[content_id]['files'].append({
                                            'file_path': obj_key,
                                            'platform': platform,
                                            'date': target_date
                                        })
                                        
                                        # platform_account_id 업데이트 (혹시 다른 파일에서 다른 값이 오면)
                                        if platform_account_id and not content_files[content_id]['platform_account_id']:
                                            content_files[content_id]['platform_account_id'] = platform_account_id
                                            
                                elif isinstance(file_data, list):
                                    # 리스트 형태인 경우 각 항목에서 추출
                                    for item in file_data:
                                        if isinstance(item, dict):
                                            content_id = item.get('contentId')
                                            platform_account_id = item.get('platformAccountId')
                                            
                                            if content_id:
                                                if content_id not in content_files:
                                                    content_files[content_id] = {
                                                        'files': [],
                                                        'platform_account_id': platform_account_id
                                                    }
                                                
                                                # 중복 파일 체크
                                                file_info = {
                                                    'file_path': obj_key,
                                                    'platform': platform,
                                                    'date': target_date
                                                }
                                                
                                                if file_info not in content_files[content_id]['files']:
                                                    content_files[content_id]['files'].append(file_info)
                                                
                                                # platform_account_id 업데이트
                                                if platform_account_id and not content_files[content_id]['platform_account_id']:
                                                    content_files[content_id]['platform_account_id'] = platform_account_id
                                
                                # 임시 파일 삭제
                                if os.path.exists(local_temp_file):
                                    os.remove(local_temp_file)
                                    
                            except json.JSONDecodeError as e:
                                print(f"⚠️ JSON decode error in {obj_key}: {e}")
                                if os.path.exists(local_temp_file):
                                    os.remove(local_temp_file)
                                continue
                                
                        else:
                            print(f"⚠️ Failed to download {obj_key}")
                            continue
                            
                    except Exception as e:
                        print(f"⚠️ Error processing {obj_key}: {e}")
                        continue
            
            print(f"📊 Found comment files for {len(content_files)} contents")
            
            return content_files
            
        except Exception as e:
            print(f"ERROR: Getting today's comment files - {e}")
            return {}

    def get_content_info_batch(self, content_ids):
        """
        여러 content ID에 대한 정보를 한번에 조회
        
        Args:
            content_ids (list): content ID 리스트
        
        Returns:
            dict: {content_id: content_info} 형태
        """
        if not content_ids:
            return {}
            
        try:
            # IN 절을 사용한 배치 조회
            placeholders = ','.join(['%s'] * len(content_ids))
            query = f"""
            SELECT content_id, published_at, platform_type_id, created_at
            FROM content 
            WHERE content_id IN ({placeholders})
            """
            
            results = self.db_manager.execute(query, content_ids, fetchall=True)
            
            content_info_dict = {}
            if results:
                for row in results:
                    content_id = row[0]
                    content_info_dict[content_id] = {
                        'content_id': content_id,
                        'published_at': row[1],
                        'platform_type_id': row[2],
                        'created_at': row[3]
                    }
                    
                print(f"📊 Retrieved info for {len(content_info_dict)} contents")
                return content_info_dict
            else:
                print("⚠️ No content info found for the given IDs")
                return {}
                
        except Exception as e:
            print(f"ERROR: Failed to get content info batch - {e}")
            return {}

    def load_all_comment_data_for_content(self, content_id, platform_type, created_at, target_date):
        """특정 content의 모든 댓글 데이터 로드 - 메모리 관리 강화"""
        print(f"📥 Loading all comment data for content_id: {content_id}")
        print(f"   Period: {created_at} ~ {target_date}")
        
        try:
            bucket_name = os.getenv('S3_BUCKET_NAME', 'your-bucket-name')
            all_comments_data = []
            temp_files_created = []  # 생성된 임시 파일들 추적
            
            # 시작 날짜 처리
            if isinstance(created_at, str):
                start_date = datetime.strptime(created_at, '%Y-%m-%d').date()
            elif isinstance(created_at, datetime):
                start_date = created_at.date()
            else:
                start_date = created_at
            
            # 날짜별로 S3에서 댓글 데이터 수집
            current_date = start_date
            found_files = 0
            
            try:
                while current_date <= target_date:
                    # S3 경로 패턴: raw_data/{platform}/comment/yyyy/MM/dd
                    year = current_date.strftime('%Y')
                    month = current_date.strftime('%m')
                    day = current_date.strftime('%d')
                    
                    s3_prefix = f"raw_data/{platform_type.lower()}/comment/{year}/{month}/{day}/"
                    
                    # 해당 날짜의 파일 목록 조회
                    objects = self.s3_connector.list_objects(bucket_name, s3_prefix)
                    
                    for obj_key in objects:
                        # 파일명 패턴: content_{content_id}_1758549426874.json
                        if obj_key.endswith('.json') and f"content_{content_id}_" in obj_key:
                            local_temp_file = f"temp_{content_id}_{current_date.strftime('%Y%m%d')}_{hash(obj_key) % 10000}.json"
                            temp_files_created.append(local_temp_file)
                            
                            try:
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
                                    
                                    found_files += 1
                                    
                            except Exception as e:
                                print(f"⚠️ Error processing {obj_key}: {e}")
                                continue
                    
                    # 다음 날짜로
                    current_date += timedelta(days=1)
                    
            finally:
                # 임시 파일들 정리
                for temp_file in temp_files_created:
                    try:
                        if os.path.exists(temp_file):
                            os.remove(temp_file)
                    except Exception as e:
                        print(f"Warning: Failed to clean temp file {temp_file}: {e}")
            
            print(f"✅ Loaded {len(all_comments_data)} comment data items from {found_files} files")
            return all_comments_data
            
        except Exception as e:
            print(f"ERROR: Loading all comment data - {e}")
            return []

    def merge_content_data(self, content_data_list):
        """
        같은 contentId의 여러 날짜 데이터를 하나로 합치기
        """
        if not content_data_list:
            return None
        
        # 첫 번째 데이터를 기준으로 시작
        merged_data = content_data_list[0].copy()
        merged_comments = []
        
        print(f"🔀 Merging {len(content_data_list)} data items for content_id: {merged_data.get('contentId')}")
        
        # 모든 데이터의 comments를 합치기
        for data in content_data_list:
            if 'comments' in data and isinstance(data['comments'], list):
                merged_comments.extend(data['comments'])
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
                # externalCommentId가 없는 경우 일단 포함
                unique_comments.append(comment)
        
        # 합쳐진 데이터 업데이트
        merged_data['comments'] = unique_comments
        merged_data['commentsCount'] = len(unique_comments)
        
        print(f"  Total comments before dedup: {len(merged_comments)}")
        print(f"  Total unique comments: {len(unique_comments)}")
        
        return merged_data

    def analyze_comments_sentiment(self, comments):
        """댓글 리스트의 감성분석"""
        results = []

        for comment in comments:
            try:
                text = comment['text']
                result = self.sentiment_model(text)

                label = result[0]['label']
                confidence = result[0]['score']

                sentiment = "positive" if label == '긍정' or label == 'LABEL_1' or label == '1' else "negative"

                comment_result = {
                    **comment,  # 기존 댓글 정보 포함
                    'sentiment': sentiment,
                    'confidence': confidence
                }

                results.append(comment_result)

            except Exception as e:
                print(f"⚠️ Error analyzing comment: {comment.get('text', '')[:50]}... - {e}")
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

        print(f"🔬 Processing content {content_id} with {len(comments)} comments...")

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
            like_score = positive_ratio * 100  # 0 ~ 100
        else:
            like_score = 0.0

        # 5. 키워드 추출 (간단한 빈도 기반)
        all_texts = [c['text'] for c in analyzed_comments]
        keywords = self.extract_keywords(all_texts)


        insight = {
            'content_id': content_id,
            'positive_comment_json': json.dumps([c['text'] for c in positive_top3],
                                                ensure_ascii=False) if positive_top3 else None,
            'negative_comment_json': json.dumps([c['text'] for c in negative_top3],
                                                ensure_ascii=False) if negative_top3 else None,
            'like_score': round(like_score, 2),
            'summary_text': None,
            'keywords_json': None,
            'model_version': os.getenv('MODEL_VERSION'),
            'snapshot_date': date.today()
        }

        print(f"  Generated insight: {len(positive_top3)} positive, {len(negative_top3)} negative, score: {like_score:.2f}")

        return insight

    def extract_keywords(self, texts):
        """간단한 키워드 추출 (빈도 기반)"""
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

    def save_to_database(self, insights):
        """데이터베이스에 인사이트 저장"""
        print(f"💾 Saving {len(insights)} insights to {self.mysql_connector.get_db_type().upper()} database...")
        
        try:
            # 배치 삽입을 위한 데이터 준비
            insert_data = []
            for insight in insights:
                insert_data.append((
                    insight['content_id'],
                    insight.get('positive_comment_json'),
                    insight.get('negative_comment_json'),
                    insight.get('like_score', 0.0),
                    insight.get('summary_text', ''),
                    insight.get('keywords_json'),
                    insight.get('model_version', os.getenv('MODEL_VERSION')),
                    insight.get('snapshot_date', date.today())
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
            
            print(f"✅ Successfully saved {len(insights)} insights to database")
            return True
            
        except Exception as e:
            print(f"ERROR: Saving to database - {e}")
            return False

    def display_results(self, insights):
        """결과 출력"""
        print("\n" + "=" * 70)
        print("📊 OPTIMIZED COMMENT SENTIMENT ANALYSIS RESULTS")
        print("=" * 70)

        for insight in insights:
            print(f"\n📄 Content ID: {insight['content_id']}")
            print(f"📊 Like Score: {insight['like_score']}")
            print(f"📝 Summary: {insight['summary_text']}")

            # 긍정 댓글 상위 3개
            if insight['positive_comment_json']:
                positive_comments = json.loads(insight['positive_comment_json'])
                print(f"\n👍 Top Positive Comments ({len(positive_comments)}):")
                for i, comment in enumerate(positive_comments, 1):
                    print(f"  {i}. {comment['text']} (likes: {comment['likesCount']})")

            # 부정 댓글 상위 3개
            if insight['negative_comment_json']:
                negative_comments = json.loads(insight['negative_comment_json'])
                print(f"\n👎 Top Negative Comments ({len(negative_comments)}):")
                for i, comment in enumerate(negative_comments, 1):
                    print(f"  {i}. {comment['text']} (likes: {comment['likesCount']})")

            print("-" * 70)

    def run_optimized_pipeline(self, target_date=None):
        """
        최적화된 파이프라인 실행
        1. 오늘 S3에 수집된 댓글 파일들 조회
        2. 해당 content들의 DB 정보 배치 조회
        3. 각 content의 전체 기간 댓글 수집 및 분석
        4. 결과 저장
        
        Args:
            target_date (date): 처리할 날짜 (None이면 오늘)
        
        Returns:
            dict: 처리 결과 통계
        """
        print("=" * 70)
        print("🚀 OPTIMIZED COMMENT SENTIMENT ANALYSIS PIPELINE")
        print("=" * 70)
        
        if target_date is None:
            target_date = datetime.now().date()
        
        print(f"📅 Processing date: {target_date}")
        
        try:
            # 1. 오늘 S3에 수집된 댓글 파일들과 content_id 조회
            print("\n🔍 Step 1: Getting today's comment files from S3...")
            today_comment_files = self.get_today_comment_files(target_date)
            
            if not today_comment_files:
                print(f"ℹ️ No comment files found for {target_date}")
                return {
                    'success': True,
                    'processed': 0,
                    'message': f'No comment data found for {target_date}'
                }
            
            content_ids = list(today_comment_files.keys())
            print(f"📊 Found {len(content_ids)} contents with comment data")
            
            # 2. 해당 content들의 DB 정보 배치 조회
            print("\n🔍 Step 2: Getting content info from database...")
            print(content_ids)
            content_info_dict = self.get_content_info_batch(content_ids)
            
            if not content_info_dict:
                print("⚠️ No content info found in database")
                return {
                    'success': False,
                    'processed': 0,
                    'message': 'No content info found in database'
                }
            
            # 3. 각 content별로 전체 기간 댓글 수집 및 분석
            print("\n🔬 Step 3: Processing comments for each content...")
            insights = []
            processed_count = 0
            failed_count = 0
            
            for content_id in content_info_dict:
                try:
                    content_info = content_info_dict[content_id]
                    platform_type_id = content_info['platform_type_id']
                    created_at = content_info['created_at']
                    
                    print(f"\n📥 Processing content_id: {content_id}")
                    print(f"   Platform: {platform_type_id}")
                    print(f"   Created: {created_at}")
                    
                    # 전체 기간 댓글 데이터 수집
                    all_comment_data = self.load_all_comment_data_for_content(
                        content_id, 
                        platform_type_id.lower(),
                        created_at,
                        target_date
                    )
                    
                    if not all_comment_data:
                        print(f"⚠️ No comment data found for content_id {content_id}")
                        failed_count += 1
                        continue
                    
                    # 여러 날짜의 데이터를 하나로 합치기
                    merged_content_data = self.merge_content_data(all_comment_data)
                    
                    if not merged_content_data or not merged_content_data.get('comments'):
                        print(f"⚠️ No valid comments found for content_id {content_id}")
                        failed_count += 1
                        continue
                    
                    # 감성 분석 및 인사이트 생성
                    insight = self.process_content_insights(merged_content_data)
                    insights.append(insight)
                    processed_count += 1
                    
                    print(f"✅ Content {content_id} processed successfully")
                    
                except Exception as e:
                    print(f"❌ Error processing content {content_id}: {e}")
                    failed_count += 1
                    continue
            
            # 4. 결과 저장 및 출력
            if insights:
                print(f"\n💾 Step 4: Saving {len(insights)} insights to database...")
                save_success = self.save_to_database(insights)
                
                if save_success:
                    print("\n🎉 Pipeline completed successfully!")
                    self.display_results(insights)
                else:
                    print("❌ Failed to save results to database")
                    return {
                        'success': False,
                        'processed': processed_count,
                        'failed': failed_count,
                        'message': 'Failed to save to database'
                    }
            else:
                print("ℹ️ No insights generated")
            
            # 최종 결과 통계
            result = {
                'success': processed_count > 0,
                'target_date': str(target_date),
                'found_contents': len(content_ids),
                'processed': processed_count,
                'failed': failed_count,
                'insights_generated': len(insights)
            }
            
            print(f"\n📊 Final Statistics:")
            print(f"   Found contents: {result['found_contents']}")
            print(f"   Successfully processed: {result['processed']}")
            print(f"   Failed: {result['failed']}")
            print(f"   Insights generated: {result['insights_generated']}")
            
            return result
            
        except Exception as e:
            print(f"💥 Pipeline error: {e}")
            return {
                'success': False,
                'processed': 0,
                'message': f'Pipeline error: {str(e)}'
            }

    def cleanup(self):
        """리소스 정리 - 메모리 누수 방지 강화"""
        try:
            print("🧹 Starting pipeline cleanup...")
            
            # S3 커넥터 임시 파일 정리
            if hasattr(self, 's3_connector'):
                self.s3_connector.cleanup_temp_files()
            
            # MySQL 연결 정리
            if hasattr(self, 'mysql_connector') and self.mysql_connector:
                self.mysql_connector.close()
            
            # 감성분석 모델 메모리 해제
            if hasattr(self, 'sentiment_model'):
                del self.sentiment_model
                self.sentiment_model = None
            
            # 임시 파일들 일괄 정리
            import glob
            temp_files = glob.glob("temp_*")
            cleaned_count = 0
            for temp_file in temp_files:
                try:
                    os.remove(temp_file)
                    cleaned_count += 1
                except:
                    pass
            
            if cleaned_count > 0:
                print(f"🧹 Cleaned {cleaned_count} temporary files")
            
            # 가비지 컬렉션 실행
            import gc
            gc.collect()
            
            print("✅ Pipeline cleanup completed")
            
        except Exception as e:
            print(f"Warning: Pipeline cleanup error: {e}")

def main():
    """메인 실행 함수"""
    pipeline = OptimizedCommentSentimentPipeline()

    try:
        # 1. 감성분석 모델 설정
        if not pipeline.setup_sentiment_model():
            return

        # 2. 최적화된 파이프라인 실행
        # 옵션 1: 오늘 날짜로 실행
        result = pipeline.run_optimized_pipeline()
        
        # 옵션 2: 특정 날짜로 실행
        # from datetime import date
        # target_date = date(2025, 9, 21)  # 예시 날짜
        # result = pipeline.run_optimized_pipeline(target_date)

        if result['success']:
            print("\n" + "=" * 70)
            print("🎉 OPTIMIZED PIPELINE COMPLETED SUCCESSFULLY!")
            print("🎯 Comment insights saved to database")
            print("=" * 70)
        else:
            print(f"\n❌ PIPELINE FAILED: {result.get('message', 'Unknown error')}")

    except Exception as e:
        print(f"💥 Pipeline error: {e}")
        import traceback
        traceback.print_exc()
    finally:
        pipeline.cleanup()

    def get_vector_db_key_for_content(self, content_id, crawled_at):
        """벡터 DB S3 키 생성 - contentId_crawledAt 형식"""
        if isinstance(crawled_at, str):
            if 'T' in crawled_at:
                date_str = crawled_at.split('T')[0].replace('-', '')
            else:
                date_str = crawled_at.replace('-', '')
        else:
            date_str = crawled_at.strftime('%Y%m%d')
        return f"vector_dbs/content_{content_id}_{date_str}.gz"

    def check_vector_db_exists_by_pattern(self, content_id):
        """패턴으로 벡터 DB 존재 여부 확인"""
        try:
            bucket_name = os.getenv('S3_BUCKET_NAME', 'your-bucket-name')
            s3_prefix = f"vector_dbs/content_{content_id}_"
            
            objects = self.s3_connector.list_objects(bucket_name, s3_prefix)
            return len(objects) > 0
        except Exception as e:
            print(f"Error checking vector DB existence: {e}")
            return False

if __name__ == "__main__":
    main()