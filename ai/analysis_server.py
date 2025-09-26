"""
통합된 댓글 분석 서버 - 기존 모듈들을 조합하여 사용
흐름: 오늘자 댓글 -> content_id 추출 -> 누적 결과 조회 -> 임베딩 모델 업데이트 -> 댓글 분석 -> 결과 저장
"""

import os
import json
from datetime import datetime, date, timedelta
from dotenv import load_dotenv

# 기존 모듈들 import
from s3_comment_sentiment_pipeline import OptimizedCommentSentimentPipeline
from summary_pipeline import InstagramVectorDBManager
from mysql_connector import DatabaseManager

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
                'model_version': 'checkpoint-18000',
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

    def run_integrated_pipeline(self, platform, target_date=None):
        """통합 파이프라인 실행 (platformAccountId 정보 활용)"""
        print("=" * 70)
        print("🚀 INTEGRATED COMMENT ANALYSIS PIPELINE")
        print("=" * 70)
        
        if target_date is None:
            target_date = datetime.now().date()
        
        print(f"📅 Processing date: {target_date}")
        
        try:
            # 1. 오늘자 댓글 파일 조회 (platformAccountId 포함)
            today_comment_files = self.sentiment_pipeline.get_today_comment_files(platform, target_date)
            
            if not today_comment_files:
                print(f"ℹ️ No comment files found for {target_date}")
                return {'success': True, 'processed': 0, 'message': f'No comment data found for {target_date}'}
            
            content_ids = list(today_comment_files.keys())
            print(f"📊 Found {len(content_ids)} contents with comment data")
            
            # 2. Content 정보 조회
            content_info_dict = self.sentiment_pipeline.get_content_info_batch(content_ids)
            
            if not content_info_dict:
                print("⚠️ No content info found in database")
                return {'success': False, 'processed': 0, 'message': 'No content info found in database'}
            
            # ===== PHASE 1: 각 content별 처리 및 즉시 저장 =====
            insights = []
            platform_account_ids = set()  # 고유한 platform_account_id 수집
            processed_count = 0
            failed_count = 0
            
            for content_id in content_info_dict:
                try:
                    print(f"\n🔄 Processing content_id: {content_id}")
                    content_info = content_info_dict[content_id]
                    
                    # S3 댓글 파일에서 platform_account_id 가져오기 (우선순위 1)
                    platform_account_id = today_comment_files[content_id].get('platform_account_id')
                    
                    # S3에서 못 가져온 경우 DB에서 조회 (우선순위 2)
                    if not platform_account_id:
                        platform_account_id = self.get_platform_account_id_from_content(content_id)
                    
                    if platform_account_id:
                        platform_account_ids.add(platform_account_id)
                        print(f"📋 Platform Account ID: {platform_account_id}")
                    else:
                        print(f"⚠️ No platform_account_id found for content {content_id}")
                    
                    # 3. 이전 분석 결과 조회
                    previous_results = self.get_previous_analysis_results(content_id, content_info.get('crawledAt'))
                    
                    # 4. 히스토리컬 댓글 데이터 로드
                    start_date = previous_results.get('last_crawled_date') or content_info['created_at']
                    historical_data = self.sentiment_pipeline.load_all_comment_data_for_content(
                        content_id, 
                        content_info['platform_type_id'].lower(),
                        start_date,
                        target_date
                    )
                    
                    if not historical_data:
                        print(f"⚠️ No comment data found for content_id {content_id}")
                        failed_count += 1
                        continue
                    
                    # 데이터 병합
                    merged_data = self.sentiment_pipeline.merge_content_data(historical_data)
                    if not merged_data or not merged_data.get('comments'):
                        print(f"⚠️ No valid comments found for content_id {content_id}")
                        failed_count += 1
                        continue
                    
                    # 4-1. 컨텐츠별, 계정별 벡터 DB 업데이트 및 컨텐츠별요약 생성
                    crawled_date = datetime.now().isoformat()
                    
                    # platform_account_id가 있는 경우에만 계정별 벡터 DB 업데이트
                    if platform_account_id:
                        self.update_platform_account_vector_db(platform_account_id, historical_data, crawled_date)
                    else:
                        print(f"⚠️ Skipping platform account vector DB update for content {content_id}")
                    
                    content_summary = self.update_vector_db_and_generate_summary(content_id, historical_data, crawled_date)
                    
                    # 4-3. 댓글 분석 (content_summary 포함)
                    insight = self.analyze_comments_with_previous_data(
                        merged_data,
                        previous_results.get('previous_positive', []),
                        previous_results.get('previous_negative', []),
                        content_summary
                    )
                        
                    if insight:
                        insights.append(insight)
                        processed_count += 1
                        print(f"✅ Content {content_id} processed successfully")
                    else:
                        failed_count += 1
                        
                except Exception as e:
                    print(f"❌ Error processing content {content_id}: {e}")
                    failed_count += 1
                    continue
            
            # 6-1. content_comment_insight 테이블 삽입
            if insights:
                save_success = self.save_insights_to_database(insights)
                
                if save_success:
                    print("\n🎉 Integrated pipeline completed successfully!")
                    self.display_results(insights)
                else:
                    print("❌ Failed to save results to database")
            else:
                print("ℹ️ No results generated")

            # ===== PHASE 2: platform_account별 일괄 처리 =====
            account_summaries = {}
            account_processed_count = 0
            account_failed_count = 0
            
            if platform_account_ids:
                print(f"\n🔄 Phase 2: Processing {len(platform_account_ids)} unique platform accounts...")
                
                crawled_date = datetime.now().isoformat()
                
                for platform_account_id in platform_account_ids:
                    try:
                        print(f"\n📊 Processing platform_account_id: {platform_account_id}")
                        
                        # Phase 2에서는 이미 업데이트된 벡터 DB에서 요약만 생성
                        account_summary = self.generate_platform_account_summary(platform_account_id)
                        
                        if account_summary:
                            account_summaries[platform_account_id] = account_summary
                            account_processed_count += 1
                            print(f"✅ Platform account {platform_account_id} processed successfully")
                        else:
                            account_failed_count += 1
                            
                    except Exception as e:
                        print(f"❌ Error processing platform account {platform_account_id}: {e}")
                        account_failed_count += 1
                        continue
                
                # 6-2. Platform Account 요약 일괄 저장
                if account_summaries:
                    print(f"\n💾 Saving {len(account_summaries)} platform account summaries...")
                    if self.save_platform_account_summary_to_database(account_summaries):
                        print("✅ Platform account summaries saved successfully")
                    else:
                        print("❌ Failed to save platform account summaries")
                
                print(f"\n📊 Phase 2 Complete - Account Processing:")
                print(f"   Processed accounts: {account_processed_count}")
                print(f"   Failed accounts: {account_failed_count}")
            else:
                print("\n⚠️ No platform account IDs found, skipping Phase 2")
            
            # 최종 결과 통계
            result = {
                'success': processed_count > 0,
                'target_date': str(target_date),
                'found_contents': len(content_ids),
                'processed': processed_count,
                'failed': failed_count,
                'insights_generated': len(insights),
                'account_summaries_generated': len(account_summaries)
            }
            
            print(f"\n📊 Final Statistics:")
            print(f"   Found contents: {result['found_contents']}")
            print(f"   Successfully processed: {result['processed']}")
            print(f"   Failed: {result['failed']}")
            print(f"   Insights generated: {result['insights_generated']}")
            print(f"   Account summaries generated: {result['account_summaries_generated']}")
            
            return result
            
        except Exception as e:
            print(f"💥 Pipeline error: {e}")
            return {'success': False, 'processed': 0, 'message': f'Pipeline error: {str(e)}'}
    
    def cleanup(self):
        """리소스 정리 - 메모리 누수 방지 강화"""
        try:
            print("🧹 Starting integrated server cleanup...")
            
            # sentiment_pipeline 정리
            if hasattr(self, 'sentiment_pipeline'):
                self.sentiment_pipeline.cleanup()
            
            # vector_manager 정리  
            if hasattr(self, 'vector_manager'):
                self.vector_manager.cleanup_local_temp_files()
            
            # DB 연결 정리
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


# analysis_server.py에 추가/수정할 메소드들

    def get_all_content_ids_from_s3(self, platform, target_date=None):
        """
        S3의 특정 날짜 폴더에서 모든 content_id들을 수집
        
        Args:
            platform (str): 플랫폼 타입
            target_date (date): 조회할 날짜 (None이면 오늘)
        
        Returns:
            list: content_id 리스트
        """
        if target_date is None:
            target_date = datetime.now().date()
            
        print(f"📋 Collecting all content IDs from S3 for {target_date}")
        
        try:
            bucket_name = os.getenv('S3_BUCKET_NAME', 'your-bucket-name')
            
            # 날짜별 S3 경로 패턴
            year = target_date.strftime('%Y')
            month = target_date.strftime('%m')
            day = target_date.strftime('%d')
            
            s3_prefix = f"raw_data/{platform}/comment/{year}/{month}/{day}/"
            print(f"🔍 Scanning S3 prefix: {s3_prefix}")
            
            # S3에서 모든 파일 목록 조회
            objects = self.sentiment_pipeline.s3_connector.list_objects(bucket_name, s3_prefix)
            
            content_ids = set()  # 중복 제거를 위해 set 사용
            
            for obj_key in objects:
                if obj_key.endswith('.json') and 'content_' in obj_key:
                    try:
                        # content_{content_id}_{숫자들}.json에서 content_id 추출
                        filename = obj_key.split('/')[-1]  # 파일명만 추출
                        if filename.startswith('content_'):
                            parts = filename.split('_')
                            if len(parts) >= 2:
                                content_id = int(parts[1])  # content_{id}_{timestamp}.json
                                content_ids.add(content_id)
                                
                    except (ValueError, IndexError) as e:
                        print(f"⚠️ Failed to parse content_id from {obj_key}: {e}")
                        continue
            
            content_id_list = sorted(list(content_ids))  # 정렬하여 일관성 있는 처리 순서 보장
            
            print(f"📊 Found {len(content_id_list)} unique content IDs: {content_id_list[:10]}{'...' if len(content_id_list) > 10 else ''}")
            return content_id_list
            
        except Exception as e:
            print(f"ERROR: Getting content IDs from S3 - {e}")
            return []

    def run_integrated_pipeline_batched(self, platform, target_date=None, batch_size=10, start_index=0):
        """
        배치 처리 방식의 통합 파이프라인 실행
        
        Args:
            platform (str): 플랫폼 타입
            target_date (date): 처리할 날짜
            batch_size (int): 배치 크기 (기본 10개씩)
            start_index (int): 시작 인덱스 (재시작용)
        
        Returns:
            dict: 처리 결과 통계
        """
        print("=" * 70)
        print("🚀 BATCHED INTEGRATED COMMENT ANALYSIS PIPELINE")
        print("=" * 70)
        
        if target_date is None:
            target_date = datetime.now().date()
        
        print(f"📅 Processing date: {target_date}")
        print(f"📦 Batch size: {batch_size}")
        print(f"🏁 Starting from index: {start_index}")
        
        try:
            # 1. S3에서 모든 content_id 수집
            print("\n📋 Step 1: Collecting all content IDs from S3...")
            all_content_ids = self.get_all_content_ids_from_s3(platform, target_date)
            
            if not all_content_ids:
                print(f"ℹ️ No content IDs found for {target_date}")
                return {'success': True, 'processed': 0, 'message': f'No content data found for {target_date}'}
            
            # 시작 인덱스부터 처리할 content_ids 선택
            remaining_content_ids = all_content_ids[start_index:]
            print(f"📊 Total content IDs: {len(all_content_ids)}, Remaining to process: {len(remaining_content_ids)}")
            
            # 전체 통계 추적
            total_stats = {
                'total_contents': len(all_content_ids),
                'processed': 0,
                'failed': 0,
                'skipped': 0,
                'insights_generated': 0,
                'account_summaries_generated': 0,
                'batches_processed': 0,
                'current_batch': 0
            }
            
            platform_account_ids = set()
            all_insights = []
            
            # 2. 배치별로 처리
            for batch_start in range(0, len(remaining_content_ids), batch_size):
                batch_end = min(batch_start + batch_size, len(remaining_content_ids))
                batch_content_ids = remaining_content_ids[batch_start:batch_end]
                
                current_batch = (start_index + batch_start) // batch_size + 1
                total_batches = (len(all_content_ids) + batch_size - 1) // batch_size
                
                print(f"\n🔄 Processing Batch {current_batch}/{total_batches}")
                print(f"📦 Content IDs: {batch_content_ids}")
                print(f"📈 Progress: {start_index + batch_start + len(batch_content_ids)}/{len(all_content_ids)} ({((start_index + batch_start + len(batch_content_ids))/len(all_content_ids)*100):.1f}%)")
                
                total_stats['current_batch'] = current_batch
                
                # 배치 처리 실행
                batch_result = self.process_content_batch(
                    batch_content_ids, 
                    platform, 
                    target_date, 
                    platform_account_ids, 
                    total_stats
                )
                
                if batch_result['insights']:
                    all_insights.extend(batch_result['insights'])
                
                total_stats['batches_processed'] += 1
                
                print(f"✅ Batch {current_batch} completed: {batch_result['processed']} processed, {batch_result['failed']} failed")
                
                # 배치마다 중간 결과 저장 (선택적)
                if len(all_insights) >= 50:  # 50개씩 모이면 저장
                    print(f"💾 Saving intermediate results ({len(all_insights)} insights)...")
                    if self.save_insights_to_database(all_insights):
                        print(f"✅ Saved {len(all_insights)} insights to database")
                        all_insights = []  # 저장 후 초기화
                    else:
                        print("⚠️ Failed to save intermediate results")
            
            # 3. 남은 insights 저장
            if all_insights:
                print(f"\n💾 Saving final batch of insights ({len(all_insights)} items)...")
                if self.save_insights_to_database(all_insights):
                    print(f"✅ Saved final {len(all_insights)} insights")
                    total_stats['insights_generated'] += len(all_insights)
                else:
                    print("❌ Failed to save final insights")
            
            # 4. Phase 2: Platform Account 요약 생성
            if platform_account_ids:
                print(f"\n🔄 Phase 2: Processing {len(platform_account_ids)} unique platform accounts...")
                account_summaries = self.process_platform_accounts_batch(platform_account_ids)
                
                if account_summaries:
                    if self.save_platform_account_summary_to_database(account_summaries):
                        total_stats['account_summaries_generated'] = len(account_summaries)
                        print(f"✅ Generated and saved {len(account_summaries)} account summaries")
            
            # 5. 최종 결과
            print(f"\n📊 Final Statistics:")
            print(f"   Total contents found: {total_stats['total_contents']}")
            print(f"   Successfully processed: {total_stats['processed']}")
            print(f"   Failed: {total_stats['failed']}")
            print(f"   Skipped: {total_stats['skipped']}")
            print(f"   Insights generated: {total_stats['insights_generated']}")
            print(f"   Account summaries: {total_stats['account_summaries_generated']}")
            print(f"   Batches processed: {total_stats['batches_processed']}")
            
            return {
                'success': total_stats['processed'] > 0,
                'target_date': str(target_date),
                **total_stats
            }
            
        except Exception as e:
            print(f"💥 Batched pipeline error: {e}")
            import traceback
            traceback.print_exc()
            return {
                'success': False, 
                'processed': total_stats.get('processed', 0),
                'message': f'Pipeline error: {str(e)}'
            }

    def process_content_batch(self, content_ids, platform, target_date, platform_account_ids_set, total_stats):
        """
        단일 배치의 content들을 처리
        
        Args:
            content_ids (list): 처리할 content ID 목록
            platform (str): 플랫폼 타입
            target_date (date): 대상 날짜
            platform_account_ids_set (set): 플랫폼 계정 ID 수집용 set
            total_stats (dict): 전체 통계 추적용 딕셔너리
        
        Returns:
            dict: 배치 처리 결과
        """
        batch_insights = []
        batch_processed = 0
        batch_failed = 0
        batch_skipped = 0
        
        try:
            # 1. Content 정보 배치 조회
            print(f"📋 Getting content info for {len(content_ids)} contents...")
            content_info_dict = self.sentiment_pipeline.get_content_info_batch(content_ids)
            
            if not content_info_dict:
                print(f"⚠️ No content info found for batch")
                total_stats['skipped'] += len(content_ids)
                return {
                    'insights': [],
                    'processed': 0,
                    'failed': 0,
                    'skipped': len(content_ids)
                }
            
            # 2. 각 content 처리
            for content_id in content_ids:
                try:
                    if content_id not in content_info_dict:
                        print(f"⚠️ No DB info for content_id {content_id}, skipping...")
                        batch_skipped += 1
                        continue
                    
                    print(f"\n📄 Processing content_id: {content_id}")
                    content_info = content_info_dict[content_id]
                    
                    # Platform account ID 수집
                    platform_account_id = self.get_platform_account_id_from_content(content_id)
                    if platform_account_id:
                        platform_account_ids_set.add(platform_account_id)
                    
                    # 이전 분석 결과 조회
                    previous_results = self.get_previous_analysis_results(content_id, content_info.get('crawledAt'))
                    
                    # 댓글 데이터 로드
                    start_date = previous_results.get('last_crawled_date') or content_info['created_at']
                    historical_data = self.sentiment_pipeline.load_all_comment_data_for_content(
                        content_id, 
                        content_info['platform_type_id'].lower(),
                        start_date,
                        target_date
                    )
                    
                    if not historical_data:
                        print(f"⚠️ No comment data found for content_id {content_id}")
                        batch_failed += 1
                        continue
                    
                    # 데이터 병합
                    merged_data = self.sentiment_pipeline.merge_content_data(historical_data)
                    if not merged_data or not merged_data.get('comments'):
                        print(f"⚠️ No valid comments for content_id {content_id}")
                        batch_failed += 1
                        continue
                    
                    # 벡터 DB 업데이트 및 요약 생성
                    crawled_date = datetime.now().isoformat()
                    
                    if platform_account_id:
                        self.update_platform_account_vector_db(platform_account_id, historical_data, crawled_date)
                    
                    content_summary = self.update_vector_db_and_generate_summary(content_id, historical_data, crawled_date)
                    
                    # 댓글 분석
                    insight = self.analyze_comments_with_previous_data(
                        merged_data,
                        previous_results.get('previous_positive', []),
                        previous_results.get('previous_negative', []),
                        content_summary
                    )
                    
                    if insight:
                        batch_insights.append(insight)
                        batch_processed += 1
                        print(f"✅ Content {content_id} processed successfully")
                    else:
                        batch_failed += 1
                        
                except Exception as e:
                    print(f"❌ Error processing content {content_id}: {e}")
                    batch_failed += 1
                    continue
            
            # 통계 업데이트
            total_stats['processed'] += batch_processed
            total_stats['failed'] += batch_failed
            total_stats['skipped'] += batch_skipped
            
            return {
                'insights': batch_insights,
                'processed': batch_processed,
                'failed': batch_failed,
                'skipped': batch_skipped
            }
            
        except Exception as e:
            print(f"ERROR: Processing content batch - {e}")
            return {
                'insights': [],
                'processed': batch_processed,
                'failed': len(content_ids) - batch_processed,
                'skipped': 0
            }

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

    def resume_pipeline_from_checkpoint(self, platform, target_date=None, checkpoint_file="pipeline_checkpoint.json"):
        """
        체크포인트에서 파이프라인 재시작
        
        Args:
            platform (str): 플랫폼 타입
            target_date (date): 대상 날짜
            checkpoint_file (str): 체크포인트 파일명
        
        Returns:
            dict: 처리 결과
        """
        try:
            if os.path.exists(checkpoint_file):
                with open(checkpoint_file, 'r') as f:
                    checkpoint = json.load(f)
                
                start_index = checkpoint.get('last_processed_index', 0) + 1
                batch_size = checkpoint.get('batch_size', 10)
                
                print(f"📁 Resuming from checkpoint: index {start_index}, batch size {batch_size}")
                
                # 체크포인트에서 재시작
                return self.run_integrated_pipeline_batched(
                    platform=platform,
                    target_date=target_date,
                    batch_size=batch_size,
                    start_index=start_index
                )
            else:
                print("📁 No checkpoint found, starting fresh")
                return self.run_integrated_pipeline_batched(platform=platform, target_date=target_date)
                
        except Exception as e:
            print(f"ERROR: Resuming from checkpoint - {e}")
            return self.run_integrated_pipeline_batched(platform=platform, target_date=target_date)

    def save_checkpoint(self, platform, target_date, processed_index, batch_size, checkpoint_file="pipeline_checkpoint.json"):
        """
        진행 상황 체크포인트 저장
        
        Args:
            platform (str): 플랫폼 타입
            target_date (date): 대상 날짜
            processed_index (int): 마지막 처리된 인덱스
            batch_size (int): 배치 크기
            checkpoint_file (str): 체크포인트 파일명
        """
        try:
            checkpoint = {
                'platform': platform,
                'target_date': str(target_date),
                'last_processed_index': processed_index,
                'batch_size': batch_size,
                'timestamp': datetime.now().isoformat()
            }
            
            with open(checkpoint_file, 'w') as f:
                json.dump(checkpoint, f, indent=2)
            
            print(f"💾 Checkpoint saved: processed up to index {processed_index}")
            
        except Exception as e:
            print(f"ERROR: Saving checkpoint - {e}")
# analysis_server.py에 추가할 최적화된 메소드들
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
        배치 단위로 인덱스를 구축하여 메모리 효율성까지 고려한 파이프라인
        """
        print("=" * 70)
        print("🚀 BATCH OPTIMIZED INTEGRATED PIPELINE")
        print("=" * 70)
        
        if target_date is None:
            target_date = datetime.now().date()
        
        print(f"📅 Processing date: {target_date}")
        print(f"📦 Batch size: {batch_size}")
        
        try:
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
                    
                    # 배치 내 content들만 필터링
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
                
                # 배치마다 중간 저장 (선택사항)
                if len(all_insights) >= 50:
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
            
            print(f"\n📊 Batch Optimized Pipeline Completed:")
            print(f"   Total processed: {total_stats['processed']}")
            print(f"   Insights generated: {total_stats['insights_generated']}")
            print(f"   Account summaries: {total_stats['account_summaries_generated']}")
            
            return {
                'success': total_stats['processed'] > 0,
                'target_date': str(target_date),
                'optimization': 'batch-index-based',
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
                
                insight = self.analyze_comments_with_previous_data(
                    merged_data,
                    previous_results.get('previous_positive', []),
                    previous_results.get('previous_negative', []),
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
                
                # 임시 파일 정리
                import gc
                gc.collect()
        
        return batch_insights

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
                                                         target_date=date.fromisoformat('2025-09-25'), 
                                                         batch_size=20)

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

if __name__ == "__main__":
    main()