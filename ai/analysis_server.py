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

    def get_today_comment_files(self, platform, target_date=None):
        """1. 오늘자 댓글 파일 조회 - 기존 모듈 사용"""
        return self.sentiment_pipeline.get_today_comment_files(platform, target_date)

    def get_content_info_batch(self, content_ids):
        """2. content_id들의 기본 정보 조회 - 기존 모듈 사용"""
        return self.sentiment_pipeline.get_content_info_batch(content_ids)

    def get_previous_analysis_results(self, content_id):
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
                result['previous_positive'] = json.loads(previous_analysis[0]) if previous_analysis[0] else []
                result['previous_negative'] = json.loads(previous_analysis[1]) if previous_analysis[1] else []
                result['last_crawled_date'] = previous_analysis[2]  # snapshot_date 사용
                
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

    def load_historical_comment_data(self, content_id, platform_type, start_date, end_date):
        """4. 지난번 crawledAt ~ 오늘까지 범위로 S3 조회 - 기존 모듈 사용"""
        return self.sentiment_pipeline.load_all_comment_data_for_content(
            content_id, platform_type, start_date, end_date
        )

    def merge_content_data(self, content_data_list):
        return self.sentiment_pipeline.merge_content_data(content_data_list)

    def update_vector_db_and_generate_summary(self, content_id, comment_data, crawled_date):
        """4-1 & 5-1. 임베딩 모델 업데이트 및 요약 생성"""
        print(f"🔄 Step 4-1 & 5-1: Updating vector DB and generating summary for content {content_id}")
        
        try:
            # 댓글 데이터를 vector manager가 처리할 수 있는 형태로 변환
            merged_data = self.merge_content_data(comment_data)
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
            summary = self.generate_content_summary_from_vectordb(collection, content_id)
            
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

    def generate_content_summary_from_vectordb(self, collection, content_id):
        """5-1-2. 벡터 DB 질의를 통한 컨텐츠 요약 생성"""
        try:
            total_count = collection.count()
            
            if total_count < 5:
                return f"Content {content_id}: 분석하기에 댓글이 부족합니다 ({total_count}개)"
            
            # 전체 댓글 데이터 가져오기
            all_data = collection.get()
            comments = all_data['documents']
            metadatas = all_data['metadatas']
            
            # 기존 vector_manager의 메소드들 활용
            representative_comments = self.vector_manager.get_representative_comments(comments)
            categorized_comments = self.vector_manager.categorize_comments(comments, metadatas)
            
            # 요약용 댓글 선택
            selected_comments = (
                representative_comments[:10] +
                categorized_comments['high_engagement'][:5] +
                categorized_comments['recent'][:5]
            )
            
            unique_comments = list(set(selected_comments))[:20]
            
            summary_prompt = f"""Content {content_id} 댓글 분석:

📊 통계:
- 총 댓글 수: {total_count}개
- 평균 좋아요: {categorized_comments['avg_likes']:.1f}개

💬 주요 댓글들:
{chr(10).join(unique_comments)}

이 컨텐츠에 대한 시청자 반응을 3-4문장으로 요약해주세요."""
            
            # GMS API 호출
            summary = self.vector_manager.call_gms_api(summary_prompt)
            
            final_summary = f"""Content {content_id} 분석 요약 (총 {total_count}개 댓글): {summary}"""
            
            print(f"✅ Generated content summary for {content_id}")
            return final_summary
            
        except Exception as e:
            print(f"ERROR: Generating content summary - {e}")
            return f"Content {content_id} 요약 생성 중 오류 발생: {str(e)}"
    
    def update_platform_account_vector_db(self, platform_account_id, comment_data, crawled_date):
        """4-1에서 사용: Platform Account별 벡터 DB만 업데이트 (요약 생성 없음)"""
        print(f"🔄 Updating platform account vector DB for account {platform_account_id}")
        
        try:
            # 댓글 데이터를 vector manager가 처리할 수 있는 형태로 변환
            merged_data = self.merge_content_data(comment_data)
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
    
    def analyze_comments_with_previous_data(self, merged_comments, previous_positive, previous_negative):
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
                like_score = (positive_ratio - 0.5) * 200
            else:
                like_score = 0.0
            
            # 기존 모듈의 메소드들 사용
            all_texts = [c['text'] for c in current_analysis]
            keywords = self.sentiment_pipeline.extract_keywords(all_texts)
            summary = self.sentiment_pipeline.generate_summary(current_positive, current_negative, like_score)
            
            insight = {
                'content_id': merged_comments['contentId'],
                'positive_comment_json': json.dumps(positive_top3, ensure_ascii=False) if positive_top3 else None,
                'negative_comment_json': json.dumps(negative_top3, ensure_ascii=False) if negative_top3 else None,
                'like_score': round(like_score, 2),
                'summary_text': summary,
                'keywords_json': json.dumps(keywords, ensure_ascii=False) if keywords else None,
                'model_version': 'checkpoint-18000',
                'snapshot_date': date.today()
            }
            
            print(f"✅ Analysis completed: {len(positive_top3)} positive, {len(negative_top3)} negative, score: {like_score:.2f}")
            return insight
            
        except Exception as e:
            print(f"ERROR: Analyzing comments with previous data - {e}")
            return None

    def save_insights_to_database(self, insights):
        """6-1.  content_comment_insight 테이블 삽입"""
        print(f"💾 Step 6-1: Saving insights to database")
        
        try:
            if insights:
                insight_save_success = self.sentiment_pipeline.save_to_database(insights)
            if not insight_save_success:
                return False
            
        except Exception as e:
            print(f"ERROR: Saving to database - {e}")
            return False
    
    def save_platform_account_summary_to_database(self, summary):
        """6-2.  content 테이블 summary_text 수정"""
        print(f"💾 Step 6-2: Saving summary_text to database")
        
        try:
            if summary:
                save_success = self.save_platform_account_summary_to_database(summary)
            if not save_success:
                return False
            
        except Exception as e:
            print(f"ERROR: Saving to database - {e}")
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
            today_comment_files = self.get_today_comment_files(platform, target_date)
            
            if not today_comment_files:
                print(f"ℹ️ No comment files found for {target_date}")
                return {'success': True, 'processed': 0, 'message': f'No comment data found for {target_date}'}
            
            content_ids = list(today_comment_files.keys())
            print(f"📊 Found {len(content_ids)} contents with comment data")
            
            # 2. Content 정보 조회
            content_info_dict = self.get_content_info_batch(content_ids)
            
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
                    previous_results = self.get_previous_analysis_results(content_id)
                    
                    # 4. 히스토리컬 댓글 데이터 로드
                    start_date = previous_results.get('last_crawled_date') or content_info['created_at']
                    historical_data = self.load_historical_comment_data(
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
                    merged_data = self.merge_content_data(historical_data)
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
        """리소스 정리 - 기존 모듈 사용"""
        self.sentiment_pipeline.cleanup()
        print("🧹 Integrated server cleanup completed")


def main():
    """메인 실행 함수"""
    server = IntegratedCommentAnalysisServer()

    
    # 감성분석 모델 설정
    if not server.setup_sentiment_model():
        print("❌ Failed to setup sentiment model")
        return
    
    platforms = os.getenv('PLATFORM_TYPES').split(',')

    for platform in platforms:
        try:
            # 통합 파이프라인 실행
            
            result = server.run_integrated_pipeline(platform, date(2025, 9, 24))
            
            # 특정 날짜로 실행하려면:
            # target_date = date(2025, 9, 21)
            # result = server.run_integrated_pipeline(target_date)

            if result['success']:
                print("\n" + "=" * 70)
                print("🎉 INTEGRATED PIPELINE COMPLETED SUCCESSFULLY!")
                print("🎯 Results saved to database")
                print("=" * 70)
            else:
                print(f"\n❌ PIPELINE FAILED: {result.get('message', 'Unknown error')}")

        except Exception as e:
            print(f"💥 Pipeline error: {e}")
            import traceback
            traceback.print_exc()
        finally:
            server.cleanup()


if __name__ == "__main__":
    main()