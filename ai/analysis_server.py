"""
통합된 댓글 분석 서버 - 기존 모듈들을 조합하여 사용
흐름: 오늘자 댓글 -> content_id 추출 -> 누적 결과 조회 -> 임베딩 모델 업데이트 -> 댓글 분석 -> 결과 저장
"""
import platform
import os
import json
from datetime import datetime, date, timedelta
from dotenv import load_dotenv
# 기존 모듈들 import
from s3_comment_sentiment_pipeline import OptimizedCommentSentimentPipeline
from summary_pipeline import InstagramVectorDBManager
from mysql_connector import DatabaseManager
import time

load_dotenv()

class IntegratedCommentAnalysisServer:
    def __init__(self):
        print("🔄 Initializing Integrated Comment Analysis Server...")
        
        # 기존 모듈들 초기화
        self.sentiment_pipeline = OptimizedCommentSentimentPipeline()
        
        # 벡터 DB 매니저 초기화
        try:
            self.vector_manager = InstagramVectorDBManager(
                s3_bucket=os.getenv('S3_BUCKET_NAME', 'your-bucket-name'),
                gms_api_key=os.getenv('GMS_API_KEY'),
                aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
                aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY')
            )
            print("✅ Vector DB manager initialized")
        except Exception as e:
            print(f"ERROR: Vector DB manager initialization failed: {e}")
            raise
        
        # 데이터베이스 매니저는 sentiment_pipeline에서 가져오기
        self.db_manager = self.sentiment_pipeline.db_manager
        self.mysql_connector = self.sentiment_pipeline.mysql_connector
        
        print("✅ Integrated server initialized successfully")


    def setup_sentiment_model(self):
        """감성분석 모델 설정 - 기존 모듈 사용"""
        return self.sentiment_pipeline.setup_sentiment_model()

    def get_platform_account_id_from_content(self, content_id):
        """content_id로부터 platform_account_id 조회"""
        try:
            query = """
            SELECT platform_account_id
            FROM content 
            WHERE content_id = %s
            """
            result = self.db_manager.execute(query, (content_id,), fetch=True)
            
            if result:
                return result[0]  # platform_account_id 반환
            else:
                print(f"No platform_account_id found for content_id: {content_id}")
                return None
                
        except Exception as e:
            print(f"ERROR: Getting platform_account_id - {e}")
            return None

    def get_previous_analysis_results(self, content_id, last_crawled_date=None):
        """3. 누적된 결과 조회 - 지난번 분석 결과와 임베딩 모델"""
        print(f"📋 Step 3: Getting previous analysis for content {content_id}")
        
        try:
            # 3-1. 기존 임베딩 모델 확인 (content별 벡터 DB)
            vector_db_exists = self.check_content_vector_db_exists(content_id)
            
            # 3-2. 지난번 댓글 분석 결과 조회
            query = """
            SELECT positive_comment_json, negative_comment_json, snapshot_date, created_at
            FROM content_comment_insight 
            WHERE content_id = %s 
            ORDER BY snapshot_date DESC 
            LIMIT 1
            """
            
            previous_analysis = self.db_manager.execute(query, (content_id,), fetch=True)
            
            result = {
                'vector_db_exists': vector_db_exists,
                'previous_positive': [],
                'previous_negative': [],
                'last_crawled_date': None
            }
            
            if previous_analysis:
                # JSON 문자열을 파싱하여 리스트로 변환
                try:
                    if previous_analysis[0]:  # positive_comment_json
                        positive_json = json.loads(previous_analysis[0])
                        # 문자열 리스트를 딕셔너리 형태로 변환
                        if isinstance(positive_json, list):
                            result['previous_positive'] = [
                                {'text': text, 'sentiment': 'positive', 'likesCount': 0} 
                                for text in positive_json if isinstance(text, str)
                            ]
                        else:
                            result['previous_positive'] = []
                            
                    if previous_analysis[1]:  # negative_comment_json  
                        negative_json = json.loads(previous_analysis[1])
                        # 문자열 리스트를 딕셔너리 형태로 변환
                        if isinstance(negative_json, list):
                            result['previous_negative'] = [
                                {'text': text, 'sentiment': 'negative', 'likesCount': 0}
                                for text in negative_json if isinstance(text, str)
                            ]
                        else:
                            result['previous_negative'] = []
                            
                except json.JSONDecodeError as e:
                    print(f"⚠️ Error parsing previous analysis JSON: {e}")
                    result['previous_positive'] = []
                    result['previous_negative'] = []
                result['last_crawled_date'] = last_crawled_date  # snapshot_date 사용
                
            print(f"✅ Previous analysis loaded for content {content_id}")
            return result
            
        except Exception as e:
            print(f"ERROR: Getting previous analysis - {e}")
            return {
                'vector_db_exists': False,
                'previous_positive': [],
                'previous_negative': [],
                'last_crawled_date': None
            }

    def check_content_vector_db_exists(self, content_id):
        """Content별 벡터 DB 존재 여부 확인"""
        try:
            bucket_name = os.getenv('S3_BUCKET_NAME', 'your-bucket-name')
            # content별 벡터 DB는 최신 날짜로 저장되므로 패턴으로 검색
            s3_prefix = f"vector_dbs/content_{content_id}_"
            
            # S3에서 해당 content의 벡터 DB 파일들 확인
            objects = self.sentiment_pipeline.s3_connector.list_objects(bucket_name, s3_prefix)
            return len(objects) > 0
                
        except Exception as e:
            print(f"Error checking content vector DB existence: {e}")
            return False

    def update_vector_db_and_generate_summary(self, content_id, comment_data, crawled_date):
        """4-1 & 5-1. 임베딩 모델 업데이트 및 요약 생성"""
        print(f"🔄 Step 4-1 & 5-1: Updating vector DB and generating summary for content {content_id}")
        
        try:
            # 댓글 데이터를 vector manager가 처리할 수 있는 형태로 변환
            merged_data = self.sentiment_pipeline.merge_content_data(comment_data)
            if not merged_data:
                return None
                
            # Content별 벡터 DB 처리를 위한 데이터 구조 변환
            vector_data = {
                "accountId": content_id,  # content_id를 account_id로 매핑
                "contentId": content_id,
                "contentUrl": merged_data.get('contentUrl', ''),
                "comments": merged_data.get('comments', []),
                "crawledAt": crawled_date
            }
            
            # 기존 벡터 DB 로드 시도
            try:
                collection = self.load_content_vector_db_from_s3(content_id, crawled_date)
            except:
                collection = self.vector_manager.get_or_create_vectordb(content_id)
            
            # 벡터 DB에 새 댓글 추가
            self.vector_manager.add_comments_to_vectordb(
                collection, 
                vector_data["comments"], 
                content_id, 
                vector_data["contentUrl"], 
                crawled_date
            )
            
            # Content별 벡터 DB 저장 (날짜 포함)
            self.save_content_vector_db_to_s3(content_id, collection, crawled_date)
            
            # 요약 생성
            summary = self.vector_manager.generate_content_summary_from_vectordb(collection, content_id)
            
            print(f"✅ Vector DB updated and summary generated for content {content_id}")
            return summary
            
        except Exception as e:
            print(f"ERROR: Updating vector DB - {e}")
            return None

    def load_content_vector_db_from_s3(self, content_id, crawled_date):
        """Content별 벡터 DB를 S3에서 로드"""
        try:
            # 날짜 문자열 처리
            if isinstance(crawled_date, str):
                if 'T' in crawled_date:
                    date_str = crawled_date.split('T')[0].replace('-', '')
                else:
                    date_str = crawled_date.replace('-', '')
            else:
                date_str = crawled_date.strftime('%Y%m%d')
            
            bucket_name = os.getenv('S3_BUCKET_NAME', 'your-bucket-name')
            s3_key = f"vector_dbs/content_{content_id}_{date_str}.gz"
            
            # 임시 파일로 다운로드
            local_temp_file = f"temp_vector_{content_id}_{date_str}.gz"
            
            if self.sentiment_pipeline.s3_connector.download_file(bucket_name, s3_key, local_temp_file):
                import gzip
                import pickle
                
                with gzip.open(local_temp_file, 'rb') as f:
                    db_data = pickle.load(f)
                
                # ChromaDB 컬렉션 복원
                import chromadb
                client = chromadb.PersistentClient(path=f"temp_chroma_{content_id}")
                collection = client.get_or_create_collection(
                    name=f"content_{content_id}",
                    metadata={"content_id": content_id}
                )
                
                if db_data and db_data.get('ids'):
                    collection.add(
                        ids=db_data['ids'],
                        embeddings=db_data['embeddings'],
                        documents=db_data['documents'],
                        metadatas=db_data['metadatas']
                    )
                
                # 임시 파일 정리
                if os.path.exists(local_temp_file):
                    os.remove(local_temp_file)
                
                print(f"✅ Loaded content vector DB with {collection.count()} items")
                return collection
            else:
                raise Exception("Vector DB file not found in S3")
                
        except Exception as e:
            print(f"Content vector DB not found, creating new: {e}")
            # 새 컬렉션 생성
            return self.vector_manager.get_or_create_vectordb(content_id)

    def save_content_vector_db_to_s3(self, content_id, collection, crawled_date):
        """Content별 벡터 DB를 날짜와 함께 S3에 저장"""
        try:
            import gzip
            import pickle
            
            # 컬렉션 데이터 추출
            data = collection.get()
            
            db_data = {
                'ids': data['ids'],
                'embeddings': data['embeddings'],
                'documents': data['documents'],
                'metadatas': data['metadatas'],
                'saved_at': datetime.now().isoformat(),
                'total_count': len(data['ids']) if data['ids'] else 0,
                'content_id': content_id,
                'crawled_date': crawled_date
            }
            
            # 날짜 문자열 처리
            if isinstance(crawled_date, str):
                if 'T' in crawled_date:
                    date_str = crawled_date.split('T')[0].replace('-', '')
                else:
                    date_str = crawled_date.replace('-', '')
            else:
                date_str = crawled_date.strftime('%Y%m%d')
            
            # 로컬에 압축 저장
            local_gz_path = f"temp_vector_{content_id}_{date_str}.gz"
            with gzip.open(local_gz_path, 'wb') as f:
                pickle.dump(db_data, f, protocol=pickle.HIGHEST_PROTOCOL)
            
            # S3에 업로드
            bucket_name = os.getenv('S3_BUCKET_NAME', 'your-bucket-name')
            s3_key = f"vector_dbs/content_{content_id}_{date_str}.gz"
            
            if self.sentiment_pipeline.s3_connector.upload_file(local_gz_path, bucket_name, s3_key):
                print(f"✅ Content vector DB saved to S3: {s3_key}")
            else:
                print(f"⚠️ Failed to save content vector DB to S3")
            
            # 로컬 파일 정리
            if os.path.exists(local_gz_path):
                os.remove(local_gz_path)
            
            return True
            
        except Exception as e:
            print(f"ERROR: Saving content vector DB - {e}")
            return False
    
    def update_platform_account_vector_db(self, platform_account_id, comment_data, crawled_date):
        """4-1에서 사용: Platform Account별 벡터 DB만 업데이트 (요약 생성 없음)"""
        print(f"🔄 Updating platform account vector DB for account {platform_account_id}")
        
        try:
            # 댓글 데이터를 vector manager가 처리할 수 있는 형태로 변환
            merged_data = self.sentiment_pipeline.merge_content_data(comment_data)
            if not merged_data:
                return False
                
            # Platform Account별 벡터 DB 처리를 위한 데이터 구조 변환
            vector_data = {
                "accountId": platform_account_id,  # platform_account_id로 매핑
                "contentId": merged_data.get('contentId', ''),
                "contentUrl": merged_data.get('contentUrl', ''),
                "comments": merged_data.get('comments', []),
                "crawledAt": crawled_date
            }
            
            # 기존 벡터 DB 로드 시도 (기존 InstagramVectorDBManager의 account 기반 메소드 사용)
            try:
                collection = self.vector_manager.get_or_create_vectordb(platform_account_id)
            except:
                collection = self.vector_manager.get_or_create_vectordb(platform_account_id)
            
            # 벡터 DB에 새 댓글 추가
            self.vector_manager.add_comments_to_vectordb(
                collection, 
                vector_data["comments"], 
                vector_data["contentId"], 
                vector_data["contentUrl"], 
                crawled_date
            )
            
            # Platform Account별 벡터 DB 저장 (기존 메소드 사용)
            self.vector_manager.save_vectordb_to_s3(platform_account_id, collection)
            
            print(f"✅ Platform account vector DB updated for account {platform_account_id}")
            return True
            
        except Exception as e:
            print(f"ERROR: Updating platform account vector DB - {e}")
            return False

    def generate_platform_account_summary(self, platform_account_id):
        """Phase 2에서 사용: Platform Account별 요약만 생성"""
        print(f"📝 Generating summary for platform_account_id: {platform_account_id}")
        
        try:
            # 기존 벡터 DB 로드 시도
            try:
                collection = self.vector_manager.get_or_create_vectordb(platform_account_id)
            except:
                collection = self.vector_manager.get_or_create_vectordb(platform_account_id)
            
            # 계정 요약 생성 (기존 메소드 사용)
            summary = self.vector_manager.generate_account_summary(collection, platform_account_id)
            
            print(f"✅ Summary generated for platform account {platform_account_id}")
            return summary
            
        except Exception as e:
            print(f"ERROR: Generating summary for platform account - {e}")
            return None
    
    def analyze_comments_with_previous_data(self, merged_comments, previous_positive, previous_negative, summary_text):
        """4-2 & 5-1-2. 지난번 결과 + 오늘 댓글 분석 도출 - 기존 모듈 사용"""
        print(f"🔬 Step 4-2 & 5-1-2: Analyzing comments with previous data")
        
        try:
            # 기존 모듈의 메소드 사용
            current_analysis = self.sentiment_pipeline.analyze_comments_sentiment(merged_comments['comments'])
            
            # 긍정/부정별로 분리
            current_positive = [c for c in current_analysis if c['sentiment'] == 'positive']
            current_negative = [c for c in current_analysis if c['sentiment'] == 'negative']
            
            # 이전 결과와 현재 결과 합치기
            all_positive = previous_positive + current_positive
            all_negative = previous_negative + current_negative
            
            # 좋아요 수 기준으로 상위 3개씩 선별
            positive_top3 = sorted(all_positive, key=lambda x: x.get('likesCount', 0), reverse=True)[:3]
            negative_top3 = sorted(all_negative, key=lambda x: x.get('likesCount', 0), reverse=True)[:3]
            
            # 호감도 점수 계산 (현재 댓글 기준)
            total_analyzed = len(current_analysis)
            if total_analyzed > 0:
                positive_ratio = len(current_positive) / total_analyzed
                like_score = positive_ratio * 100  # 0 ~ 100
            else:
                like_score = 0.0

            # 기존 모듈의 메소드들 사용
            all_texts = [c['text'] for c in current_analysis]
            keywords = self.sentiment_pipeline.extract_keywords(all_texts)
            
            # 댓글 텍스트만 배열로 추출
            positive_comment_texts = [comment['text'] for comment in positive_top3]
            negative_comment_texts = [comment['text'] for comment in negative_top3]
        

            insight = {
                'content_id': merged_comments['contentId'],
                'positive_comment_json': json.dumps(positive_comment_texts, ensure_ascii=False) if positive_comment_texts else None,
                'negative_comment_json': json.dumps(negative_comment_texts, ensure_ascii=False) if negative_comment_texts else None,
                'like_score': round(like_score, 2),
                'summary_text': summary_text,
                'keywords_json': None, # 추후 변경
                'model_version': os.getenv('MODEL_VERSION'),
                'snapshot_date': date.today()
            }
            
            print(f"✅ Analysis completed: {len(positive_top3)} positive, {len(negative_top3)} negative, score: {like_score:.2f}")
            return insight
            
        except Exception as e:
            print(f"ERROR: Analyzing comments with previous data - {e}")
            return None

    def save_insights_to_database(self, insights):
        """6-1. content_comment_insight 테이블 삽입"""
        print(f"💾 Step 6-1: Saving {len(insights)} insights to database")
        
        try:
            if insights:
                insight_save_success = self.sentiment_pipeline.save_to_database(insights)
                if insight_save_success:
                    print("✅ Insights saved successfully to content_comment_insight table")
                    return True
                else:
                    print("❌ Failed to save insights to database")
                    return False
            else:
                print("ℹ️ No insights to save")
                return True
            
        except Exception as e:
            print(f"ERROR: Saving insights to database - {e}")
            import traceback
            traceback.print_exc()
            return False
    
    def save_platform_account_summary_to_database(self, summaries_dict):
        """6-2. platform_account 테이블의 summary_text 업데이트"""
        print(f"💾 Step 6-2: Saving {len(summaries_dict)} platform account summaries to database")
        
        try:
            # 배치 업데이트를 위한 데이터 준비
            update_data = []
            for platform_account_id, summary in summaries_dict.items():
                update_data.append((summary, platform_account_id))
            
            # platform_account 테이블의 summary_text 컬럼 업데이트
            update_sql = """
                UPDATE platform_account 
                SET summary_text = %s, updated_at = CURRENT_TIMESTAMP
                WHERE platform_account_id = %s
            """
            
            # 배치 실행
            success_count = 0
            for summary, platform_account_id in update_data:
                try:
                    self.db_manager.execute(update_sql, (summary, platform_account_id))
                    success_count += 1
                    print(f"  ✅ Updated summary for platform_account_id: {platform_account_id}")
                except Exception as e:
                    print(f"  ❌ Failed to update platform_account_id {platform_account_id}: {e}")
                    continue
            
            print(f"✅ Successfully saved {success_count}/{len(summaries_dict)} platform account summaries")
            return success_count > 0
            
        except Exception as e:
            print(f"ERROR: Saving platform account summaries - {e}")
            return False

    def display_results(self, insights):
        """결과 출력 - 기존 모듈 사용"""
        self.sentiment_pipeline.display_results(insights)

    def cleanup(self):
        """리소스 정리 - 통합된 메인 cleanup 메소드"""
        try:
            print("🧹 Starting integrated server cleanup...")
            
            # 1. Vector manager 정리
            if hasattr(self, 'vector_manager'):
                self.vector_manager.cleanup_all_resources()
            
            # 2. Sentiment pipeline 정리
            if hasattr(self, 'sentiment_pipeline'):
                self.sentiment_pipeline.cleanup()
            
            # 3. MySQL 연결 부드러운 정리 (연결 유지)
            if hasattr(self, 'mysql_connector'):
                self.mysql_connector.close()
            
            # 추가 임시 파일들 정리
            import glob
            temp_files = glob.glob("temp_*")
            for temp_file in temp_files:
                try:
                    os.remove(temp_file)
                except:
                    pass
            
            print("✅ Integrated server cleanup completed")
            
        except Exception as e:
            print(f"Warning: Cleanup error: {e}")

    def process_platform_accounts_batch(self, platform_account_ids, batch_size=5):
        """
        플랫폼 계정들을 배치로 처리하여 요약 생성
        
        Args:
            platform_account_ids (set): 플랫폼 계정 ID 집합
            batch_size (int): 계정 처리 배치 크기
        
        Returns:
            dict: {platform_account_id: summary} 형태의 딕셔너리
        """
        account_summaries = {}
        account_list = list(platform_account_ids)
        
        print(f"🔄 Processing {len(account_list)} platform accounts in batches of {batch_size}")
        
        for i in range(0, len(account_list), batch_size):
            batch_accounts = account_list[i:i + batch_size]
            batch_num = (i // batch_size) + 1
            total_batches = (len(account_list) + batch_size - 1) // batch_size
            
            print(f"\n📦 Processing account batch {batch_num}/{total_batches}: {batch_accounts}")
            
            for platform_account_id in batch_accounts:
                try:
                    print(f"📊 Generating summary for account {platform_account_id}...")
                    summary = self.generate_platform_account_summary(platform_account_id)
                    
                    if summary:
                        account_summaries[platform_account_id] = summary
                        print(f"✅ Summary generated for account {platform_account_id}")
                    else:
                        print(f"⚠️ Failed to generate summary for account {platform_account_id}")
                        
                except Exception as e:
                    print(f"❌ Error processing account {platform_account_id}: {e}")
                    continue
        
        print(f"📊 Account processing completed: {len(account_summaries)}/{len(account_list)} successful")
        return account_summaries

    def build_period_content_index(self, platform, start_date, end_date):
        """
        기간별 content_id 파일 인덱스를 한 번에 구축
        
        Returns:
            dict: {content_id: [{'file_path': str, 'date': date}]} 형태
        """
        print(f"🔍 Building period content index: {start_date} ~ {end_date}")
        
        try:
            bucket_name = os.getenv('S3_BUCKET_NAME', 'your-bucket-name')
            content_index = {}
            
            current_date = start_date
            total_files_scanned = 0
            
            while current_date <= end_date:
                year = current_date.strftime('%Y')
                month = current_date.strftime('%m') 
                day = current_date.strftime('%d')
                
                s3_prefix = f"raw_data/{platform}/comment/{year}/{month}/{day}/"
                
                # 해당 날짜의 모든 파일 조회
                try:
                    objects = self.sentiment_pipeline.s3_connector.list_objects(bucket_name, s3_prefix)
                    
                    for obj_key in objects:
                        if obj_key.endswith('.json') and 'content_' in obj_key:
                            try:
                                filename = obj_key.split('/')[-1]
                                if filename.startswith('content_'):
                                    parts = filename.split('_')
                                    if len(parts) >= 2:
                                        content_id = int(parts[1])
                                        
                                        file_info = {
                                            'file_path': obj_key,
                                            'date': current_date
                                        }
                                        
                                        if content_id not in content_index:
                                            content_index[content_id] = []
                                        
                                        content_index[content_id].append(file_info)
                                        total_files_scanned += 1
                                        
                            except (ValueError, IndexError):
                                continue
                                
                except Exception as date_error:
                    print(f"⚠️ Error scanning {current_date}: {date_error}")
                    
                current_date += timedelta(days=1)
            
            print(f"📊 Period index built: {len(content_index)} contents, {total_files_scanned} files")
            return content_index
            
        except Exception as e:
            print(f"ERROR: Building period content index - {e}")
            return {}

    def load_content_comments_from_index(self, content_id, file_index):
        """
        인덱스를 사용하여 특정 content의 모든 댓글 데이터 로드 (최적화됨)
        
        Args:
            content_id (int): 컨텐츠 ID
            file_index (list): 해당 content의 파일 정보 리스트
        
        Returns:
            list: 모든 댓글 데이터
        """
        print(f"📥 Loading comments for content {content_id} from {len(file_index)} files")
        
        try:
            bucket_name = os.getenv('S3_BUCKET_NAME', 'your-bucket-name')
            all_comments_data = []
            loaded_files = 0
            
            for file_info in file_index:
                obj_key = file_info['file_path']
                file_date = file_info['date']
                
                try:
                    # 임시 파일로 다운로드
                    local_temp_file = f"temp_{content_id}_{file_date.strftime('%Y%m%d')}_{hash(obj_key) % 10000}.json"
                    
                    if self.sentiment_pipeline.s3_connector.download_file(bucket_name, obj_key, local_temp_file):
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
                        
                        loaded_files += 1
                        
                        # 임시 파일 삭제
                        if os.path.exists(local_temp_file):
                            os.remove(local_temp_file)
                            
                    else:
                        print(f"⚠️ Failed to download {obj_key}")
                        
                except Exception as file_error:
                    print(f"⚠️ Error processing {obj_key}: {file_error}")
                    continue
            
            print(f"✅ Loaded {len(all_comments_data)} comment data items from {loaded_files} files")
            return all_comments_data
            
        except Exception as e:
            print(f"ERROR: Loading content comments from index - {e}")
            return []

    def run_batch_optimized_pipeline(self, platform, target_date=None, batch_size=50):
        """
        배치 단위로 인덱스를 구축하여 메모리 효율성까지 고려한 파이프라인 - 파일 핸들 관리 강화
        """
        print("=" * 70)
        print("🚀 BATCH OPTIMIZED INTEGRATED PIPELINE")
        print("=" * 70)
        
        if target_date is None:
            target_date = datetime.now().date()
        
        try:
            # 초기 파일 핸들 상태 확인
            initial_handles = self.check_and_cleanup_file_handles()
            
            # 1. 오늘자 댓글 파일들 조회
            today_comment_files = self.sentiment_pipeline.get_today_comment_files(platform, target_date)
            
            if not today_comment_files:
                return {'success': True, 'processed': 0, 'message': f'No comment data found for {target_date}'}
            
            content_ids = list(today_comment_files.keys())
            print(f"📊 Found {len(content_ids)} contents")
            
            # 2. Content 정보 배치 조회
            content_info_dict = self.sentiment_pipeline.get_content_info_batch(content_ids)
            
            if not content_info_dict:
                return {'success': False, 'processed': 0, 'message': 'No content info found in database'}
            
            # 전체 통계
            total_stats = {
                'total_contents': len(content_ids),
                'processed': 0,
                'failed': 0,
                'insights_generated': 0,
                'account_summaries_generated': 0
            }
            
            platform_account_ids = set()
            all_insights = []
            
            # 3. 배치별 처리
            for batch_start in range(0, len(content_ids), batch_size):
                batch_end = min(batch_start + batch_size, len(content_ids))
                batch_content_ids = content_ids[batch_start:batch_end]
                
                batch_num = (batch_start // batch_size) + 1
                total_batches = (len(content_ids) + batch_size - 1) // batch_size
                
                print(f"\n📦 Processing Batch {batch_num}/{total_batches}")
                print(f"📋 Content IDs: {batch_content_ids}")
                
                # 배치 시작 전 파일 핸들 체크
                batch_start_handles = self.check_and_cleanup_file_handles()
                
                # 배치별 기간 인덱스 구축
                batch_content_info = {cid: content_info_dict[cid] for cid in batch_content_ids if cid in content_info_dict}
                
                if not batch_content_info:
                    print(f"⚠️ No content info for batch {batch_num}")
                    continue
                
                # 해당 배치의 최소 날짜 계산
                batch_dates = [info['created_at'] for info in batch_content_info.values() if info.get('created_at')]
                
                if batch_dates:
                    min_date = min(batch_dates)
                    if isinstance(min_date, str):
                        min_date = datetime.strptime(min_date, '%Y-%m-%d').date()
                    elif isinstance(min_date, datetime):
                        min_date = min_date.date()
                    
                    # 배치별 인덱스 구축 (메모리 효율적)
                    print(f"🔍 Building index for batch {batch_num}: {min_date} ~ {target_date}")
                    batch_index = self.build_period_content_index(platform, min_date, target_date)
                    
                    # 배치 내 contents들만 필터링
                    filtered_index = {cid: batch_index.get(cid, []) for cid in batch_content_ids if cid in batch_index}
                else:
                    filtered_index = {}
                
                # 배치 내 각 content 처리
                batch_insights = self.process_content_batch_with_index(
                    batch_content_ids, 
                    batch_content_info,
                    today_comment_files,
                    filtered_index,
                    platform_account_ids,
                    target_date
                )
                
                if batch_insights:
                    all_insights.extend(batch_insights)
                    total_stats['processed'] += len(batch_insights)
                
                print(f"✅ Batch {batch_num} completed: {len(batch_insights)} insights generated")
                
                # 배치 완료 후 파일 핸들 정리
                batch_end_handles = self.check_and_cleanup_file_handles()
                print(f"📊 File handles: {batch_start_handles} → {batch_end_handles}")
                
                # 배치마다 중간 저장
                if len(all_insights) >= batch_size:
                    print(f"💾 Saving intermediate results ({len(all_insights)} insights)...")
                    if self.save_insights_to_database(all_insights):
                        total_stats['insights_generated'] += len(all_insights)
                        all_insights = []
            
            # 최종 저장
            if all_insights:
                if self.save_insights_to_database(all_insights):
                    total_stats['insights_generated'] += len(all_insights)
            
            # Platform Account 처리
            if platform_account_ids:
                account_summaries = self.process_platform_accounts_batch(platform_account_ids)
                if account_summaries:
                    if self.save_platform_account_summary_to_database(account_summaries):
                        total_stats['account_summaries_generated'] = len(account_summaries)
            
            # 최종 파일 핸들 상태 확인
            final_handles = self.check_and_cleanup_file_handles()
            print(f"📊 Final file handles: {initial_handles} → {final_handles}")
            
            print(f"\n📊 Batch Optimized Pipeline Completed:")
            print(f"   Total processed: {total_stats['processed']}")
            print(f"   Insights generated: {total_stats['insights_generated']}")
            print(f"   Account summaries: {total_stats['account_summaries_generated']}")
            
            return {
                'success': total_stats['processed'] > 0,
                'target_date': str(target_date),
                'optimization': 'batch-index-based-with-file-handle-management',
                **total_stats
            }
            
        except Exception as e:
            print(f"💥 Batch optimized pipeline error: {e}")
            return {'success': False, 'processed': 0, 'message': f'Pipeline error: {str(e)}'}

    def process_content_batch_with_index(self, batch_content_ids, batch_content_info, 
                                        today_comment_files, filtered_index, 
                                        platform_account_ids_set, target_date):
        """인덱스를 활용한 배치 처리 - 메모리 관리 강화"""
        batch_insights = []
        
        for content_id in batch_content_ids:
            collection = None  # 컬렉션 변수 초기화
            try:
                if content_id not in batch_content_info:
                    continue
                    
                content_info = batch_content_info[content_id]
                
                # Platform account ID 수집
                platform_account_id = today_comment_files[content_id].get('platform_account_id')
                if not platform_account_id:
                    platform_account_id = self.get_platform_account_id_from_content(content_id)
                
                if platform_account_id:
                    platform_account_ids_set.add(platform_account_id)
                
                # 이전 분석 결과 조회
                previous_results = self.get_previous_analysis_results(content_id, content_info.get('crawledAt'))
                
                # 인덱스를 사용한 댓글 데이터 로드
                if content_id in filtered_index and filtered_index[content_id]:
                    historical_data = self.load_content_comments_from_index(content_id, filtered_index[content_id])
                else:
                    # Fallback to original method
                    start_date = previous_results.get('last_crawled_date') or content_info['created_at']
                    historical_data = self.sentiment_pipeline.load_all_comment_data_for_content(
                        content_id, 
                        content_info['platform_type_id'].lower(),
                        start_date,
                        target_date
                    )
                
                if not historical_data:
                    continue
                
                merged_data = self.sentiment_pipeline.merge_content_data(historical_data)
                if not merged_data or not merged_data.get('comments'):
                    continue
                
                # 벡터 DB 업데이트 및 분석
                crawled_date = datetime.now().isoformat()
                
                if platform_account_id:
                    self.update_platform_account_vector_db(platform_account_id, historical_data, crawled_date)
                
                content_summary = self.update_vector_db_and_generate_summary(content_id, historical_data, crawled_date)
                
                insight = self.sentiment_pipeline.process_content_insights(
                    merged_data,
                    content_summary
                )
                
                if insight:
                    batch_insights.append(insight)
                    
            except Exception as e:
                print(f"❌ Error in batch processing content {content_id}: {e}")
                continue
            finally:
                # 각 content 처리 후 메모리 정리
                if collection:
                    try:
                        del collection
                    except:
                        pass
                
                # 5. 강제 가비지 컬렉션
                import gc
                gc.collect()
        
        return batch_insights

    def run_platform_account_analysis_pipeline(self, platform_account_id, target_date=None):
        """
        1. platformAccountId를 파라미터로 받아서 해당 계정의 모든 컨텐츠 분석
        
        Args:
            platform_account_id (int): 플랫폼 계정 ID
            target_date (date): 분석할 날짜 (기본값: 오늘)
        
        Returns:
            dict: 분석 결과 및 통계
        """
        print("=" * 70)
        print(f"🚀 PLATFORM ACCOUNT ANALYSIS PIPELINE")
        print(f"📊 Account ID: {platform_account_id}")
        print("=" * 70)
        
        if target_date is None:
            target_date = datetime.now().date()
        
        try:
            # 초기 파일 핸들 상태 확인
            initial_handles = self.check_and_cleanup_file_handles()
            
            # 1. 해당 계정의 모든 content_id 조회
            content_ids = self.get_content_ids_by_platform_account(platform_account_id)
            
            if not content_ids:
                return {
                    'success': False, 
                    'processed': 0, 
                    'message': f'No contents found for platform_account_id: {platform_account_id}'
                }
            
            print(f"📋 Found {len(content_ids)} contents for account {platform_account_id}")
            
            # 2. 각 content에 대해 오늘자 S3 파일 확인 및 분석
            processed_insights = []
            processed_count = 0
            total_stats = {
                'total_contents': len(content_ids),
                'files_found': 0,
                'processed': 0,
                'insights_generated': 0
            }
            
            for i, content_id in enumerate(content_ids):
                try:
                    # 파일 핸들 상태 주기적 확인 (10개마다)
                    if i % 10 == 0:
                        current_handles = self.check_and_cleanup_file_handles()
                        if current_handles > 800:
                            import time
                            time.sleep(1)
                    
                    # S3에서 해당 content의 오늘자 파일 검색
                    today_files = self.find_content_files_by_path(content_id, target_date=target_date)
                    
                    if not today_files:
                        print(f"  ⚠️ No files found for content {content_id} on {target_date}")
                        continue
                    
                    total_stats['files_found'] += 1
                    print(f"  📁 Processing content {content_id} ({len(today_files)} files)")
                    
                    # Content 정보 조회
                    content_info = self.get_content_info_single(content_id)
                    if not content_info:
                        print(f"  ⚠️ No content info found for {content_id}")
                        continue
                    
                    # S3에서 해당 content의 오늘자 댓글 데이터 로드
                    platform_type = content_info['platform_type_id'].lower()
                    all_comment_data = self.load_comment_data_from_files(today_files, content_id)
                    
                    if not all_comment_data:
                        print(f"  ⚠️ No comment data for content {content_id}")
                        continue
                    
                    # 댓글 데이터 병합
                    merged_data = self.sentiment_pipeline.merge_content_data(all_comment_data)
                    if not merged_data or not merged_data.get('comments'):
                        print(f"  ⚠️ No valid comments for content {content_id}")
                        continue
                    
                    # 벡터 DB 업데이트 및 요약 생성
                    crawled_date = datetime.now().isoformat()
                    content_summary = self.update_vector_db_and_generate_summary(
                        content_id, all_comment_data, crawled_date
                    )
                    
                    # 플랫폼 계정 벡터 DB 업데이트
                    self.update_platform_account_vector_db(
                        platform_account_id, all_comment_data, crawled_date
                    )
                    
                    # 감정 분석 및 인사이트 생성
                    insight = self.sentiment_pipeline.process_content_insights(
                        merged_data, content_summary
                    )
                    
                    if insight:
                        processed_insights.append(insight)
                        total_stats['processed'] += 1
                        processed_count += 1
                        print(f"  ✅ Content {content_id} processed successfully")
                    
                except Exception as e:
                    print(f"  ❌ Error processing content {content_id}: {e}")
                    continue
                finally:
                    # 각 content 처리 후 리소스 정리
                    self.cleanup_vector_resources_immediately(content_id)
                    
                    # 주기적 가비지 컬렉션 (5개마다)
                    if processed_count % 5 == 0:
                        import gc
                        gc.collect()
            
            # 3. 인사이트 데이터베이스 저장
            if processed_insights:
                if self.save_insights_to_database(processed_insights):
                    total_stats['insights_generated'] = len(processed_insights)
                    print(f"✅ Saved {len(processed_insights)} insights to database")
            
            # 4. 플랫폼 계정 요약 생성 및 저장
            account_summary = self.generate_platform_account_summary(platform_account_id)
            if account_summary:
                summary_dict = {platform_account_id: account_summary}
                if self.save_platform_account_summary_to_database(summary_dict):
                    print(f"✅ Platform account summary saved for {platform_account_id}")
            
            # 최종 파일 핸들 상태 확인
            final_handles = self.check_and_cleanup_file_handles()
            print(f"📊 File handles: {initial_handles} → {final_handles}")
            
            print(f"\n🎉 PLATFORM ACCOUNT ANALYSIS COMPLETED!")
            print(f"📊 Results: {total_stats}")
            
            return {
                'success': total_stats['processed'] > 0,
                'platform_account_id': platform_account_id,
                'target_date': str(target_date),
                **total_stats
            }
            
        except Exception as e:
            print(f"💥 Platform account analysis error: {e}")
            import traceback
            traceback.print_exc()
            return {
                'success': False, 
                'processed': 0, 
                'message': f'Pipeline error: {str(e)}'
            }
        finally:
            # 최종 정리
            self.check_and_cleanup_file_handles()

    def find_existing_content_ids_in_s3(self, platform, target_date, start_content_id, max_count=200):
        """
        S3에서 실제 존재하는 content ID들을 찾아서 반환
        
        Args:
            platform (str): 플랫폼 이름
            target_date (date): 대상 날짜
            start_content_id (int): 시작 content ID
            max_count (int): 최대 찾을 개수
        
        Returns:
            list: 실제 존재하는 content ID 리스트
        """
        print(f"🔍 Finding existing content IDs in S3 starting from {start_content_id}")
        
        try:
            bucket_name = os.getenv('S3_BUCKET_NAME', 'your-bucket-name')
            
            # 날짜별 S3 경로 패턴
            year = target_date.strftime('%Y')
            month = target_date.strftime('%m')
            day = target_date.strftime('%d')
            
            s3_prefix = f"raw_data/{platform.lower()}/comment/{year}/{month}/{day}/"
            
            print(f"🔍 Scanning S3 path: {s3_prefix}")
            
            # 해당 날짜의 모든 파일 목록 조회
            objects = self.sentiment_pipeline.s3_connector.list_objects(bucket_name, s3_prefix)
            
            existing_content_ids = set()
            
            for obj_key in objects:
                if obj_key.endswith('.json') and 'content_' in obj_key:
                    try:
                        # 파일명에서 content ID 추출
                        filename = obj_key.split('/')[-1]
                        if filename.startswith('content_'):
                            parts = filename.split('_')
                            if len(parts) >= 2:
                                content_id = int(parts[1])
                                
                                # start_content_id 이상인 것만 수집
                                if content_id >= start_content_id:
                                    existing_content_ids.add(content_id)
                                    
                    except (ValueError, IndexError):
                        continue
            
            # 정렬해서 상위 max_count 개만 반환
            sorted_content_ids = sorted(list(existing_content_ids))[:max_count]
            
            print(f"📊 Found {len(sorted_content_ids)} existing content IDs (showing first 10): {sorted_content_ids[:10]}")
            
            return sorted_content_ids
            
        except Exception as e:
            print(f"ERROR: Finding existing content IDs - {e}")
            return []

    def run_content_batch_analysis_pipeline(self, platform, start_content_id, max_count, target_date):
        """
        최적화된 컨텐츠 배치 분석 파이프라인 - S3에 실제 존재하는 content ID만 처리
        
        Args:
            platform (str): 플랫폼 이름 
            start_content_id (int): 시작 content ID
            max_count (int): 최대 처리할 content 개수
            target_date (date or str): 분석할 날짜 (YYYY-MM-DD)
        
        Returns:
            dict: 분석 결과 및 통계
        """
        print("=" * 70)
        print(f"🚀 OPTIMIZED CONTENT BATCH ANALYSIS PIPELINE")
        print(f"📊 Platform: {platform}")
        print(f"📊 Start Content ID: {start_content_id}")
        print(f"📊 Max Count: {max_count}")
        print(f"📅 Target Date: {target_date}")
        print("=" * 70)
        
        # 날짜 형식 처리
        if isinstance(target_date, str):
            target_date = datetime.strptime(target_date, '%Y-%m-%d').date()
        
        try:
            # 초기 파일 핸들 상태 확인
            initial_handles = self.check_and_cleanup_file_handles()
            
            # 1. S3에서 실제 존재하는 content ID들 찾기
            existing_content_ids = self.find_existing_content_ids_in_s3(
                platform, target_date, start_content_id, max_count
            )
            
            if not existing_content_ids:
                return {
                    'success': False,
                    'processed': 0,
                    'message': f'No content files found in S3 for {platform} on {target_date} starting from {start_content_id}'
                }
            
            print(f"📋 Processing {len(existing_content_ids)} existing contents")
            
            # 2. 각 content에 대해 해당 날짜의 S3 파일 확인 및 분석
            processed_insights = []
            platform_account_ids = set()
            total_stats = {
                'found_in_s3': len(existing_content_ids),
                'files_loaded': 0,
                'processed': 0,
                'insights_generated': 0,
                'unique_accounts': 0,
                'failed': 0
            }
            
            for i, content_id in enumerate(existing_content_ids):
                try:
                    # 파일 핸들 상태 주기적 확인 (10개마다)
                    if i % 10 == 0:
                        current_handles = self.check_and_cleanup_file_handles()
                        if current_handles > 800:
                            import time
                            time.sleep(1)
                    
                    print(f"  📄 Processing content {content_id} ({i+1}/{len(existing_content_ids)})")
                    
                    # S3에서 해당 content의 지정 날짜 파일 검색 (이미 존재한다는 것을 알고 있으므로 더 효율적)
                    target_files = self.find_content_files_by_path(
                        content_id, 
                        platforms=[platform], 
                        target_date=target_date
                    )
                    
                    if not target_files:
                        print(f"    ⚠️ No files found for content {content_id} (unexpected)")
                        total_stats['failed'] += 1
                        continue
                    
                    total_stats['files_loaded'] += 1
                    
                    # Content 정보 조회
                    content_info = self.get_content_info_single(content_id)
                    if not content_info:
                        print(f"    ⚠️ No content info found for {content_id}")
                        total_stats['failed'] += 1
                        continue
                    
                    # Platform account ID 수집
                    platform_account_id = self.get_platform_account_id_from_content(content_id)
                    if platform_account_id:
                        platform_account_ids.add(platform_account_id)
                    
                    # S3에서 해당 content의 지정 날짜 댓글 데이터 로드
                    comment_data = self.load_comment_data_from_files(target_files, content_id)
                    
                    if not comment_data:
                        print(f"    ⚠️ No comment data for content {content_id} on {target_date}")
                        total_stats['failed'] += 1
                        continue
                    
                    # 댓글 데이터 병합
                    merged_data = self.sentiment_pipeline.merge_content_data(comment_data)
                    if not merged_data or not merged_data.get('comments'):
                        print(f"    ⚠️ No valid comments for content {content_id}")
                        total_stats['failed'] += 1
                        continue
                    
                    # 벡터 DB 업데이트 및 요약 생성
                    crawled_date = target_date.isoformat()
                    content_summary = self.update_vector_db_and_generate_summary(
                        content_id, comment_data, crawled_date
                    )
                    
                    # 플랫폼 계정 벡터 DB 업데이트
                    if platform_account_id:
                        self.update_platform_account_vector_db(
                            platform_account_id, comment_data, crawled_date
                        )
                    
                    # 감정 분석 및 인사이트 생성
                    insight = self.sentiment_pipeline.process_content_insights(
                        merged_data, content_summary
                    )
                    
                    if insight:
                        processed_insights.append(insight)
                        total_stats['processed'] += 1
                        print(f"    ✅ Content {content_id} processed successfully")
                    else:
                        total_stats['failed'] += 1
                    
                except Exception as e:
                    print(f"    ❌ Error processing content {content_id}: {e}")
                    total_stats['failed'] += 1
                    continue
                finally:
                    # 각 content 처리 후 리소스 정리
                    self.cleanup_vector_resources_immediately(content_id)
                    
                    # 주기적 가비지 컬렉션 (5개마다)
                    if (i + 1) % 5 == 0:
                        import gc
                        gc.collect()
            
            # 3. 인사이트 데이터베이스 저장
            if processed_insights:
                if self.save_insights_to_database(processed_insights):
                    total_stats['insights_generated'] = len(processed_insights)
                    print(f"✅ Saved {len(processed_insights)} insights to database")
            
            # 4. 각 플랫폼 계정 요약 생성 및 저장
            total_stats['unique_accounts'] = len(platform_account_ids)
            if platform_account_ids:
                account_summaries = self.process_platform_accounts_batch(platform_account_ids)
                if account_summaries:
                    if self.save_platform_account_summary_to_database(account_summaries):
                        print(f"✅ Platform account summaries saved for {len(account_summaries)} accounts")
            
            # 최종 파일 핸들 상태 확인
            final_handles = self.check_and_cleanup_file_handles()
            print(f"📊 File handles: {initial_handles} → {final_handles}")
            
            print(f"\n🎉 OPTIMIZED CONTENT BATCH ANALYSIS COMPLETED!")
            print(f"📊 Results: {total_stats}")
            
            return {
                'success': total_stats['processed'] > 0,
                'platform': platform,
                'start_content_id': start_content_id,
                'target_date': str(target_date),
                'optimization': 'S3-scan-based',
                **total_stats
            }
            
        except Exception as e:
            print(f"💥 Optimized content batch analysis error: {e}")
            import traceback
            traceback.print_exc()
            return {
                'success': False, 
                'processed': 0, 
                'message': f'Pipeline error: {str(e)}'
            }
        finally:
            # 최종 정리
            self.check_and_cleanup_file_handles()


    # === 헬퍼 메소드들 ===
    
    def get_content_ids_by_platform_account(self, platform_account_id):
        """플랫폼 계정 ID로 모든 content_id 조회"""
        try:
            query = """
            SELECT content_id 
            FROM content 
            WHERE platform_account_id = %s
            ORDER BY content_id ASC
            """
            results = self.db_manager.execute(query, (platform_account_id,), fetchall=True)
            
            if results:
                content_ids = [row[0] for row in results]
                print(f"📋 Found {len(content_ids)} contents for platform_account_id: {platform_account_id}")
                return content_ids
            else:
                print(f"⚠️ No contents found for platform_account_id: {platform_account_id}")
                return []
                
        except Exception as e:
            print(f"ERROR: Getting content IDs by platform account - {e}")
            return []

    def get_content_info_single(self, content_id):
        """단일 content ID에 대한 정보 조회"""
        try:
            query = """
            SELECT content_id, published_at, platform_type_id, created_at
            FROM content 
            WHERE content_id = %s
            """
            result = self.db_manager.execute(query, (content_id,), fetch=True)
            
            if result:
                return {
                    'content_id': result[0],
                    'published_at': result[1],
                    'platform_type_id': result[2],
                    'created_at': result[3]
                }
            else:
                return None
                
        except Exception as e:
            print(f"ERROR: Getting content info for {content_id} - {e}")
            return None

    def find_content_files_by_path(self, content_id, platforms=os.getenv('PLATFORM_TYPES').split(','), target_date=date.today):
        """특정 날짜에 해당 content의 S3 파일들 검색"""
        try:
            bucket_name = os.getenv('S3_BUCKET_NAME', 'your-bucket-name')
            
            # 날짜별 S3 경로 패턴
            year = target_date.strftime('%Y')
            month = target_date.strftime('%m')
            day = target_date.strftime('%d')
            
            # 모든 플랫폼에서 검색
            found_files = []
            
            for platform in platforms:
                s3_prefix = f"raw_data/{platform.lower()}/comment/{year}/{month}/{day}/"
                
                # 해당 경로의 파일 목록 조회
                objects = self.sentiment_pipeline.s3_connector.list_objects(bucket_name, s3_prefix)
                
                for obj_key in objects:
                    # content_{content_id}_ 패턴으로 시작하는 파일 찾기
                    if obj_key.endswith('.json') and f"content_{content_id}_" in obj_key:
                        found_files.append({
                            'file_path': obj_key,
                            'platform': platform,
                            'date': target_date
                        })
            
            return found_files
            
        except Exception as e:
            print(f"ERROR: Finding content files for {content_id} on {target_date} - {e}")
            return []

    def load_comment_data_from_files(self, file_list, content_id):
        """파일 목록을 받아서 실제 S3에서 댓글 데이터 로드 - 파일 핸들 관리 강화"""
        print(f"📥 Loading comment data from {len(file_list)} files for content {content_id}")
        
        try:
            bucket_name = os.getenv('S3_BUCKET_NAME', 'your-bucket-name')
            all_comment_data = []
            temp_files_created = []
            loaded_files = 0
            
            try:
                for file_info in file_list:
                    obj_key = file_info['file_path']
                    file_date = file_info['date']
                    
                    try:
                        # 임시 파일명 생성
                        local_temp_file = f"temp_{content_id}_{file_date.strftime('%Y%m%d')}_{hash(obj_key) % 10000}.json"
                        temp_files_created.append(local_temp_file)
                        
                        # S3에서 파일 다운로드
                        if self.sentiment_pipeline.s3_connector.download_file(bucket_name, obj_key, local_temp_file):
                            # JSON 파일 읽기 - 명시적 파일 핸들 관리
                            with open(local_temp_file, 'r', encoding='utf-8') as f:
                                file_data = json.load(f)
                            
                            # 데이터 구조에 따라 처리
                            if isinstance(file_data, list):
                                for item in file_data:
                                    if item.get('contentId') == content_id:
                                        all_comment_data.append(item)
                            elif file_data.get('contentId') == content_id:
                                all_comment_data.append(file_data)
                            else:
                                # 파일 전체가 해당 content의 데이터라고 가정
                                all_comment_data.append(file_data)
                            
                            loaded_files += 1
                            
                        else:
                            print(f"⚠️ Failed to download {obj_key}")
                            
                    except Exception as file_error:
                        print(f"⚠️ Error processing {obj_key}: {file_error}")
                        continue
                    finally:
                        # 즉시 임시 파일 삭제
                        self._safe_remove_temp_file(local_temp_file, temp_files_created)
                
            finally:
                # 남은 임시 파일들 정리
                self._cleanup_remaining_temp_files(temp_files_created)
                
                # S3 커넥터의 임시 파일도 정리
                self.sentiment_pipeline.s3_connector.cleanup_temp_files()
            
            print(f"✅ Loaded {len(all_comment_data)} comment data items from {loaded_files} files")
            return all_comment_data
            
        except Exception as e:
            print(f"ERROR: Loading comment data from files - {e}")
            return []

    def check_and_cleanup_file_handles(self):
        """파일 핸들 상태 확인 및 정리"""
        try:
            import psutil
            import os
            
            # 현재 프로세스의 열린 파일 수 확인
            process = psutil.Process(os.getpid())
            open_files = process.open_files()
            file_count = len(open_files)
            
            # 800개 이상이면 경고
            if file_count > 800:
                print(f"⚠️ High file handle count: {file_count}")
                
                # 임시 파일들 정리 시도
                import glob
                temp_files = glob.glob("temp_*")
                cleaned = 0
                for temp_file in temp_files:
                    try:
                        if os.path.exists(temp_file):
                            os.remove(temp_file)
                            cleaned += 1
                    except:
                        pass
                
                if cleaned > 0:
                    print(f"🧹 Cleaned {cleaned} temp files")
                
                # 가비지 컬렉션 강제 실행
                import gc
                gc.collect()
            
            return file_count
            
        except ImportError:
            # psutil이 없으면 기본값 반환
            return 100
        except Exception as e:
            print(f"Warning: File handle check failed: {e}")
            return 100

    def cleanup_vector_resources_immediately(self, content_id):
        """벡터 리소스 즉시 정리"""
        try:
            # ChromaDB 클라이언트 정리
            if hasattr(self, 'vector_manager') and hasattr(self.vector_manager, '_chroma_clients'):
                if content_id in self.vector_manager._chroma_clients:
                    try:
                        del self.vector_manager._chroma_clients[content_id]
                    except:
                        pass
            
            # 활성 컬렉션 정리
            if hasattr(self, 'vector_manager') and hasattr(self.vector_manager, '_active_collections'):
                if content_id in self.vector_manager._active_collections:
                    try:
                        del self.vector_manager._active_collections[content_id]
                    except:
                        pass
            
            # 임시 디렉토리 정리
            import shutil
            temp_dirs = [f"temp_chroma_{content_id}", f"/tmp/vector_dbs/content_{content_id}"]
            for temp_dir in temp_dirs:
                try:
                    if os.path.exists(temp_dir):
                        shutil.rmtree(temp_dir)
                except:
                    pass
                    
        except Exception as e:
            print(f"Warning: Vector resource cleanup failed for {content_id}: {e}")

    def _safe_remove_temp_file(self, temp_file, temp_files_list):
        """안전한 임시 파일 제거"""
        try:
            if os.path.exists(temp_file):
                os.remove(temp_file)
                
            # 리스트에서도 제거
            if temp_file in temp_files_list:
                temp_files_list.remove(temp_file)
                
        except Exception as e:
            print(f"Warning: Failed to remove temp file {temp_file}: {e}")

    def _cleanup_remaining_temp_files(self, temp_files_list):
        """남은 임시 파일들 일괄 정리"""
        for temp_file in temp_files_list[:]:  # 복사본으로 순회
            try:
                if os.path.exists(temp_file):
                    os.remove(temp_file)
                temp_files_list.remove(temp_file)
            except Exception as e:
                print(f"Warning: Failed to cleanup {temp_file}: {e}")
    
def main():
    """메인 실행 함수 - 배치 처리 버전"""
    server = IntegratedCommentAnalysisServer()

    # 감성분석 모델 설정
    if not server.setup_sentiment_model():
        print("❌ Failed to setup sentiment model")
        return
    
    platforms = os.getenv('PLATFORM_TYPES').split(',')

    for platform in platforms:
        try:
            print(f"\n{'='*50}")
            print(f"🚀 Processing platform: {platform}")
            print(f"{'='*50}")
            
            result = server.run_batch_optimized_pipeline(platform, 
                                                         target_date=date.fromisoformat('2025-09-29'), 
                                                         batch_size=30)

            if result['success']:
                print(f"\n🎉 PIPELINE COMPLETED FOR {platform.upper()}!")
            else:
                print(f"\n❌ PIPELINE FAILED FOR {platform.upper()}: {result.get('message', 'Unknown error')}")

        except Exception as e:
            print(f"💥 Platform {platform} error: {e}")
            import traceback
            traceback.print_exc()
        finally:
            server.cleanup()

def main_platform_account_analysis():
    """플랫폼 계정 기반 분석 메인 함수"""
    server = IntegratedCommentAnalysisServer()

    try:
        # 감성분석 모델 설정
        if not server.setup_sentiment_model():
            print("❌ Failed to setup sentiment model")
            return

        print(f"\n{'='*50}")
        print(f"🚀 PLATFORM ACCOUNT ANALYSIS")
        print(f"{'='*50}")
        
        # 분석할 플랫폼 계정 ID들 (예시)
        platform_account_ids = [12345, 67890, 11111]  # 실제 ID로 변경 필요
        target_date = date.fromisoformat('2025-09-29')  # 분석할 날짜
        
        total_results = []
        
        for platform_account_id in platform_account_ids:
            try:
                print(f"\n🔍 Processing platform account: {platform_account_id}")
                
                result = server.run_platform_account_analysis_pipeline(
                    platform_account_id=platform_account_id,
                    target_date=target_date
                )
                
                total_results.append(result)
                
                if result['success']:
                    print(f"✅ Account {platform_account_id} completed successfully!")
                    print(f"   - Processed: {result['processed']} contents")
                    print(f"   - Insights: {result['insights_generated']}")
                else:
                    print(f"❌ Account {platform_account_id} failed: {result.get('message', 'Unknown error')}")
                    
            except Exception as e:
                print(f"💥 Account {platform_account_id} error: {e}")
                import traceback
                traceback.print_exc()
                continue
        
        # 전체 결과 요약
        successful = [r for r in total_results if r['success']]
        print(f"\n🎉 PLATFORM ACCOUNT ANALYSIS COMPLETED!")
        print(f"📊 Summary: {len(successful)}/{len(platform_account_ids)} accounts processed successfully")
        
        for result in successful:
            print(f"   - Account {result['platform_account_id']}: {result['processed']} contents")

    except Exception as e:
        print(f"💥 Platform account analysis error: {e}")
        import traceback
        traceback.print_exc()
    finally:
        server.cleanup()


def main_content_batch_analysis():
    """컨텐츠 배치 분석 메인 함수"""
    server = IntegratedCommentAnalysisServer()

    try:
        # 감성분석 모델 설정
        if not server.setup_sentiment_model():
            print("❌ Failed to setup sentiment model")
            return

        print(f"\n{'='*50}")
        print(f"🚀 CONTENT BATCH ANALYSIS")
        print(f"{'='*50}")
        
        # 배치 분석 설정
        current_start_id = 42     # 시작 content ID
        max_count = 60             # 한 번에 처리할 컨텐츠 수
        target_date = '2025-09-29'  # 분석할 날짜 (문자열 형식)
        
        total_results = []

        try:
            
            result = server.run_content_batch_analysis_pipeline(
                'youtube',
                current_start_id,
                max_count,
                target_date
            )
            
            total_results.append(result)
            
            if result['success']:
                print(f"✅ Batch  completed successfully!")
                print(f"   - Processed: {result['processed']} contents")
                print(f"   - Insights: {result['insights_generated']}")
                print(f"   - Unique accounts: {result['unique_accounts']}")
            else:
                print(f"❌ Batch failed: {result.get('message', 'Unknown error')}")    
        except Exception as e:
            import traceback
            traceback.print_exc()
    
        # 전체 결과 요약
        successful = [r for r in total_results if r['success']]
        total_processed = sum(r['processed'] for r in successful)
        total_insights = sum(r['insights_generated'] for r in successful)
        
        print(f"\n🎉 CONTENT BATCH ANALYSIS COMPLETED!")

    except Exception as e:
        print(f"💥 Content batch analysis error: {e}")
        import traceback
        traceback.print_exc()
    finally:
        server.cleanup()

if __name__ == "__main__":
    main_content_batch_analysis()