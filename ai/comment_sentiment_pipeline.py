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
from s3_spark_connector import S3SparkConnector
from s3_connector import S3Connector

# .env 파일 로드
load_dotenv()

class CommentSentimentPipeline:
    def __init__(self):
        self.s3_spark_connector = S3SparkConnector(region='ap-northeast-2')
        self.s3_connector = S3Connector()
        self.sentiment_model = None
        self.db_connection = None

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
            # MySQL 연결 정보 (환경변수에서 로드)
            self.db_connection = mysql.connector.connect(
                host=os.getenv('MYSQL_HOST', 'localhost'),
                user=os.getenv('MYSQL_USER', 'root'),
                password=os.getenv('MYSQL_PASSWORD', ''),
                database=os.getenv('MYSQL_DATABASE', 'test'),
                charset='utf8mb4'
            )
            print("SUCCESS: MySQL connection established")
            return True
        except Exception as e:
            print(f"ERROR: MySQL connection - {e}")
            print("Note: Using SQLite as fallback")
            # SQLite를 fallback으로 사용
            return self.setup_sqlite_fallback()

    def setup_sqlite_fallback(self):
        """SQLite fallback 설정"""
        import sqlite3
        try:
            db_path = os.getenv('SQLITE_DB_PATH', './comment_insights.db')
            self.db_connection = sqlite3.connect(db_path)
            cursor = self.db_connection.cursor()

            # MySQL과 유사한 테이블 구조 생성
            cursor.execute("""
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
            """)

            self.db_connection.commit()
            print("SUCCESS: SQLite fallback database setup")
            return True
        except Exception as e:
            print(f"ERROR: SQLite setup - {e}")
            return False

    def get_content_info(self, content_id):
        """
    특정 컨텐츠 ID로 published_at과 platform_type_id를 조회
    
    Args:
        content_id (int): 조회할 컨텐츠 ID
        
    Returns:
        dict: {'published_at': datetime, 'platform_type_id': str} 또는 None
    """
    try:
        cursor = self.db_connection.cursor(dictionary=True)
        
        query = """
        SELECT published_at, platform_type_id 
        FROM content 
        WHERE content_id = %s
        """
        
        cursor.execute(query, (content_id,))
        result = cursor.fetchone()
        
        if result:
            print(f"Content ID {content_id} found:")
            print(f"  - Published at: {result['published_at']}")
            print(f"  - Platform type: {result['platform_type_id']}")
            return result
        else:
            print(f"Content ID {content_id} not found")
            return None
            
    except Exception as e:
        print(f"ERROR: Failed to query content - {e}")
        return None
    finally:
        if cursor:
            cursor.close()

    def load_s3_comment_data(self, contentId, contentStartDate) :
        # 영상 최초 업로드 일 구하기
        data = []
        # 영상 최초 업로드 날짜부터 모든 날의 댓글 구하기
        # 댓글을 영상별로 긁어올 걸 그랬나
        return data
 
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
        print(f"Saving {len(insights)} insights to database...")

        try:
            cursor = self.db_connection.cursor()

            # 기존 데이터 삭제 (테스트용)
            if hasattr(self.db_connection, 'execute'):  # SQLite
                cursor.execute("DELETE FROM content_comment_insight")
            else:  # MySQL
                cursor.execute("DELETE FROM content_comment_insight")

            # 새 데이터 삽입
            for insight in insights:
                if hasattr(self.db_connection, 'execute'):  # SQLite
                    cursor.execute("""
                        INSERT INTO content_comment_insight
                        (content_id, positive_comment_json, negative_comment_json,
                         like_score, summary_text, keywords_json, model_version, snapshot_date)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """, (
                        insight['content_id'],
                        insight['positive_comment_json'],
                        insight['negative_comment_json'],
                        insight['like_score'],
                        insight['summary_text'],
                        insight['keywords_json'],
                        insight['model_version'],
                        insight['snapshot_date']
                    ))
                else:  # MySQL
                    cursor.execute("""
                        INSERT INTO content_comment_insight
                        (content_id, positive_comment_json, negative_comment_json,
                         like_score, summary_text, keywords_json, model_version, snapshot_date)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    """, (
                        insight['content_id'],
                        insight['positive_comment_json'],
                        insight['negative_comment_json'],
                        insight['like_score'],
                        insight['summary_text'],
                        insight['keywords_json'],
                        insight['model_version'],
                        insight['snapshot_date']
                    ))

            self.db_connection.commit()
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

    def analyze_specific_content(self, contentId) :
        load_s3_comment_data(contentId)
        

    def run_pipeline(self):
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

    def cleanup(self):
        """리소스 정리"""
        if self.db_connection:
            self.db_connection.close()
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
        success = pipeline.run_pipeline()

        if success:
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