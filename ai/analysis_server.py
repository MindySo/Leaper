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
# Windows/Unix 호환성을 위한 조건부 import
try:
    import resource
    HAS_RESOURCE = True
except ImportError:
    HAS_RESOURCE = False
    print("⚠️ Running on Windows - resource module not available")

try:
    import psutil
    HAS_PSUTIL = True
except ImportError:
    HAS_PSUTIL = False
    print("⚠️ psutil not available - install with: pip install psutil")

def check_system_limits():
    """시스템 파일 핸들 한계 확인 - Windows/Unix 호환"""
    try:
        system_name = platform.system()
        print(f"📊 System: {system_name}")
        
        if HAS_RESOURCE and system_name != "Windows":
            # Unix/Linux 시스템
            soft_limit, hard_limit = resource.getrlimit(resource.RLIMIT_NOFILE)
            
            print(f"📊 System file descriptor limits:")
            print(f"   Soft limit: {soft_limit}")
            print(f"   Hard limit: {hard_limit}")
            
            if HAS_PSUTIL:
                process = psutil.Process(os.getpid())
                open_files_count = len(process.open_files())
                usage_percentage = (open_files_count / soft_limit) * 100
                
                print(f"   Currently open: {open_files_count} ({usage_percentage:.1f}%)")
                
                if usage_percentage > 80:
                    print(f"⚠️ WARNING: High file descriptor usage ({usage_percentage:.1f}%)")
                    return False
                elif usage_percentage > 60:
                    print(f"⚠️ CAUTION: Moderate file descriptor usage ({usage_percentage:.1f}%)")
                    
        else:
            # Windows 시스템
            print("📊 Windows system detected")
            if HAS_PSUTIL:
                process = psutil.Process(os.getpid())
                open_files_count = len(process.open_files())
                print(f"   Currently open files: {open_files_count}")
                
                # Windows의 기본 한계는 대략 2048-8192
                estimated_limit = 2048
                usage_percentage = (open_files_count / estimated_limit) * 100
                
                if usage_percentage > 80:
                    print(f"⚠️ WARNING: High file usage ({usage_percentage:.1f}% of estimated limit)")
                    return False
                elif usage_percentage > 60:
                    print(f"⚠️ CAUTION: Moderate file usage ({usage_percentage:.1f}% of estimated limit)")
            else:
                print("   Cannot check file usage without psutil")
        
        return True
        
    except Exception as e:
        print(f"Error checking system limits: {e}")
        return False

def optimize_system_limits():
    """시스템 리소스 한계 최적화 시도 - Windows/Unix 호환"""
    try:
        system_name = platform.system()
        
        if HAS_RESOURCE and system_name != "Windows":
            # Unix/Linux 시스템
            soft_limit, hard_limit = resource.getrlimit(resource.RLIMIT_NOFILE)
            recommended_limit = 4096
            
            if soft_limit < recommended_limit:
                try:
                    new_limit = min(hard_limit, recommended_limit)
                    resource.setrlimit(resource.RLIMIT_NOFILE, (new_limit, hard_limit))
                    print(f"✅ Increased file descriptor limit: {soft_limit} → {new_limit}")
                    return True
                except PermissionError:
                    print("⚠️ Cannot increase file descriptor limit (permission denied)")
                    print("   Consider running: ulimit -n 4096")
                    return False
            else:
                print(f"✅ File descriptor limit is adequate: {soft_limit}")
                return True
        else:
            # Windows 시스템
            print("✅ Windows system - file limits managed by OS")
            print("   If you encounter 'too many open files' errors:")
            print("   - Restart the application")
            print("   - Reduce batch sizes")
            print("   - Ensure proper file cleanup")
            return True
            
    except Exception as e:
        print(f"Error optimizing system limits: {e}")
        return False


class FileHandleMonitor:
    """파일 핸들 모니터링 클래스 - Windows/Unix 호환"""
    
    def __init__(self):
        self.initial_count = 0
        self.peak_count = 0
        self.system_name = platform.system()
        
    def start_monitoring(self):
        """모니터링 시작"""
        if not HAS_PSUTIL:
            print("⚠️ Cannot start file handle monitoring (psutil required)")
            return
            
        try:
            process = psutil.Process(os.getpid())
            self.initial_count = len(process.open_files())
            self.peak_count = self.initial_count
            print(f"🔍 File handle monitoring started: {self.initial_count} files")
        except Exception as e:
            print(f"⚠️ Cannot start file handle monitoring: {e}")
    
    def check_current(self):
        """현재 상태 확인"""
        if not HAS_PSUTIL:
            return 0
            
        try:
            process = psutil.Process(os.getpid())
            current_count = len(process.open_files())
            
            if current_count > self.peak_count:
                self.peak_count = current_count
            
            return current_count
            
        except Exception as e:
            print(f"Warning: File handle check error: {e}")
            return 0
    
    def report_final(self):
        """최종 리포트"""
        if not HAS_PSUTIL:
            print("📊 File handle monitoring not available (psutil required)")
            return
            
        try:
            final_count = self.check_current()
            print(f"📊 File handle monitoring report:")
            print(f"   System: {self.system_name}")
            print(f"   Initial: {self.initial_count}")
            print(f"   Peak: {self.peak_count}")
            print(f"   Final: {final_count}")
            print(f"   Net change: {final_count - self.initial_count}")
            
            if final_count > self.initial_count:
                print(f"⚠️ Potential file handle leak detected")
            else:
                print(f"✅ No file handle leak detected")
            
        except Exception as e:
            print(f"Error in file handle report: {e}")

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

    def is_windows(self):
        """Windows 환경 여부 확인"""
        return platform.system().lower() == 'windows'

    def cleanup_vector_resources_immediately(self, content_id):
        """벡터DB 사용 후 즉시 리소스 정리 - Windows 환경 강화"""
        try:
            if hasattr(self, 'vector_manager'):
                # Windows/Unix 공통 처리
                self.vector_manager.cleanup_account_resources(content_id)
                print(f"🔧 Immediate cleanup completed for content {content_id}")
            
            # 강제 가비지 컬렉션
            import gc
            gc.collect()
            
        except Exception as e:
            print(f"Warning: Immediate vector cleanup error for content {content_id}: {e}")


    def check_and_cleanup_file_handles(self):
        """파일 핸들 상태 확인 및 적극적 정리"""
        try:
            if not HAS_PSUTIL:
                return 0
                
            import psutil
            import os
            
            process = psutil.Process(os.getpid())
            open_files_count = len(process.open_files())
            
            print(f"📊 Current open files: {open_files_count}")
            
            # 임계치 도달 시 정리
            if open_files_count > 500:
                print("⚠️ Too many open files, performing cleanup...")
                
                # S3 커넥터 정리
                if hasattr(self.sentiment_pipeline, 's3_connector'):
                    self.sentiment_pipeline.s3_connector.cleanup_temp_files()
                
                # 벡터 매니저 정리
                if hasattr(self, 'vector_manager'):
                    self.vector_manager.cleanup_all_resources()
                
                # 전체 임시 파일 정리
                self._cleanup_temp_files()
                
                # 가비지 컬렉션
                import gc
                gc.collect()
                
                new_count = len(psutil.Process(os.getpid()).open_files())
                print(f"✅ After cleanup: {new_count} open files")
                
            return open_files_count
            
        except Exception as e:
            print(f"Warning: File handle check error: {e}")
            return 0

    def _cleanup_all_temp_files(self):
        """모든 임시 파일 적극적 정리 - 강화 버전"""
        try:
            import glob
            import time
            import shutil
            
            print("🧹 Cleaning temporary files...")
            
            temp_patterns = [
                "temp_*",
                "*.tmp", 
                "*chroma*",
                "*vector*"
            ]
            
            cleaned_count = 0
            
            for pattern in temp_patterns:
                try:
                    files = glob.glob(pattern, recursive=True)
                    for file_path in files:
                        for attempt in range(3):
                            try:
                                if os.path.isdir(file_path):
                                    shutil.rmtree(file_path, ignore_errors=True)
                                else:
                                    if os.path.exists(file_path):
                                        os.remove(file_path)
                                cleaned_count += 1
                                break
                            except (PermissionError, OSError):
                                if attempt < 2:
                                    time.sleep(0.2)
                                    import gc
                                    gc.collect()
                                    continue
                                break
                            except:
                                break
                except:
                    continue
            
            if cleaned_count > 0:
                print(f"🧹 Cleaned {cleaned_count} temporary files")
                
        except Exception as e:
            print(f"Warning: Temp files cleanup error: {e}")


    def force_emergency_cleanup(self):
        """긴급 상황 시 모든 리소스 강제 정리 - 간소화된 버전"""
        try:
            print("🚨 EMERGENCY CLEANUP - Enhanced version...")
            
            # 1. ChromaDB 강제 정리
            if hasattr(self, 'vector_manager') and self.vector_manager:
                try:
                    self.vector_manager.force_close_all_resources()
                except Exception as e:
                    print(f"Warning: ChromaDB cleanup failed: {e}")
            
            # 2. S3 커넥터 강제 정리
            if hasattr(self.sentiment_pipeline, 's3_connector'):
                try:
                    self.sentiment_pipeline.s3_connector.force_cleanup_all_resources()
                except Exception as e:
                    print(f"Warning: S3 cleanup failed: {e}")
            
            # 3. 전체 임시 파일 정리
            self._cleanup_temp_files()
            
            # 4. 강제 가비지 컬렉션
            import gc
            import time
            
            for i in range(5):
                collected = gc.collect()
                if collected == 0 and i > 2:
                    break
                time.sleep(0.3)
            
            # 5. Windows 특화 대기
            if platform.system().lower() == 'windows':
                time.sleep(2)
            
            print("✅ Emergency cleanup completed")
            
        except Exception as e:
            print(f"💥 Emergency cleanup failed: {e}")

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
                try:
                    self.mysql_connector.soft_cleanup()
                except Exception as e:
                    print(f"Warning: MySQL cleanup error: {e}")
            
            # 4. 임시 파일 정리
            self._cleanup_temp_files()
            
            # 5. 최종 가비지 컬렉션
            import gc
            gc.collect()
            
            print("✅ Integrated server cleanup completed")
            
        except Exception as e:
            print(f"Warning: Cleanup error: {e}")


    def _cleanup_temp_files(self):
        """임시 파일 정리 - 통합된 버전"""
        try:
            import glob
            import time
            import os
            
            print("🧹 Starting integrated temp file cleanup...")
            
            temp_patterns = [
                "temp_*",
                "*.tmp", 
                "chroma_*",
                "*_temp_*"
            ]
            
            cleaned_count = 0
            failed_count = 0
            
            for pattern in temp_patterns:
                try:
                    temp_files = glob.glob(pattern)
                    for temp_file in temp_files:
                        for attempt in range(3):
                            try:
                                if os.path.exists(temp_file):
                                    if os.path.isdir(temp_file):
                                        import shutil
                                        shutil.rmtree(temp_file, ignore_errors=True)
                                    else:
                                        os.remove(temp_file)
                                    cleaned_count += 1
                                    break
                            except (PermissionError, OSError):
                                if attempt < 2:
                                    time.sleep(0.5)
                                    import gc
                                    gc.collect()
                                    continue
                                else:
                                    failed_count += 1
                                    break
                            except Exception:
                                failed_count += 1
                                break
                except Exception as e:
                    print(f"Warning: Pattern {pattern} cleanup error: {e}")
                    continue
            
            if cleaned_count > 0:
                print(f"🧹 Server: cleaned {cleaned_count} temp files/dirs")
            if failed_count > 0:
                print(f"⚠️ Server: failed to clean {failed_count} files (may be in use)")
                
        except Exception as e:
            print(f"Warning: Server temp files cleanup error: {e}")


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

    def process_content_batch_with_index(self, batch_content_ids, batch_content_info, 
                                        today_comment_files, filtered_index, 
                                        platform_account_ids_set, target_date):
        """인덱스를 활용한 배치 처리 - 파일 핸들 관리 강화"""
        batch_insights = []
        processed_count = 0
        
        for content_id in batch_content_ids:
            collection = None
            try:
                # 더 자주 파일 핸들 상태 확인 (5개마다)
                if processed_count % 5 == 0:
                    current_handles = self.check_and_cleanup_file_handles()
                    if current_handles > 800:  # 임계치 도달 시 잠시 대기
                        import time
                        time.sleep(2)
                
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
                    start_date = previous_results.get('last_crawled_date') or content_info['created_at']
                    historical_data = self.sentiment_pipeline.load_all_comment_data_for_content(
                        content_id, 
                        content_info['platform_type_id'].lower(),
                        target_date,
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
                    
                processed_count += 1
                    
            except Exception as e:
                print(f"⚠️ Error in batch processing content {content_id}: {e}")
                continue
            finally:
                # 각 content 처리 후 즉시 적극적 리소스 정리
                self.cleanup_vector_resources_immediately(content_id)
                
                # 컬렉션 메모리 해제
                if collection:
                    try:
                        del collection
                    except:
                        pass
                
                # 임시 파일 정리 - S3 커넥터
                if hasattr(self, 'sentiment_pipeline') and hasattr(self.sentiment_pipeline, 's3_connector'):
                    self.sentiment_pipeline.s3_connector.cleanup_temp_files()
                
                # 더 자주 가비지 컬렉션 (3개마다)
                if processed_count % 3 == 0:
                    import gc
                    gc.collect()
        
        return batch_insights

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
        finally:
            # 최종 정리
            self.check_and_cleanup_file_handles()


def main():
    """메인 실행 함수 - 플랫폼 간 완전 정리 추가"""
    
    server = IntegratedCommentAnalysisServer()

    # 시스템 한계 확인 및 최적화
    print("🔧 Checking system resources...")
    check_system_limits()
    optimize_system_limits()

    # 파일 핸들 모니터링 시작
    monitor = FileHandleMonitor()
    monitor.start_monitoring()

    # 감성분석 모델 설정
    if not server.setup_sentiment_model():
        print("⚠️ Failed to setup sentiment model")
        return
    
    platforms = os.getenv('PLATFORM_TYPES').split(',')

    try: 
        for platform_idx, platform in enumerate(platforms):
            try:
                print(f"\n{'='*50}")
                print(f"🚀 Processing platform: {platform}")
                print(f"{'='*50}")

                # 플랫폼 처리 전 파일 핸들 체크
                current_handles = monitor.check_current()
                print(f"📊 File handles before processing: {current_handles}")

                result = server.run_batch_optimized_pipeline(platform, 
                                                            target_date=date.fromisoformat('2025-09-24'), 
                                                            batch_size=50)

                if result['success']:
                    print(f"\n🎉 PIPELINE COMPLETED FOR {platform.upper()}!")
                else:
                    print(f"\n⚠️ PIPELINE FAILED FOR {platform.upper()}: {result.get('message', 'Unknown error')}")

                # ✨ 각 플랫폼 처리 후 완전 정리 (새로 추가)
                print(f"\n🧹 Complete cleanup after {platform.upper()} processing...")
                
                # 1. 벡터 매니저 완전 초기화
                if hasattr(server, 'vector_manager') and server.vector_manager is not None:
                    server.vector_manager.force_close_chromadb_resources()
                    server.vector_manager.cleanup_local_temp_files()
                    
                    # 벡터 매니저 재생성 (다음 플랫폼을 위해)
                    if platform_idx < len(platforms) - 1:  # 마지막 플랫폼이 아니라면
                        print("🔄 Reinitializing vector manager for next platform...")
                        try:
                            server.vector_manager = InstagramVectorDBManager(
                                s3_bucket=os.getenv('S3_BUCKET_NAME', 'your-bucket-name'),
                                gms_api_key=os.getenv('GMS_API_KEY'),
                                aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
                                aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY')
                            )
                            print("✅ Vector manager reinitialized")
                        except Exception as e:
                            print(f"⚠️ Vector manager reinit failed: {e}")
                
                # 2. S3 커넥터 완전 정리 및 재생성
                if hasattr(server.sentiment_pipeline, 's3_connector'):
                    server.sentiment_pipeline.s3_connector.force_cleanup_all_resources()
                    
                    # S3 커넥터 재생성 (다음 플랫폼을 위해)
                    if platform_idx < len(platforms) - 1:
                        print("🔄 Reinitializing S3 connector for next platform...")
                        try:
                            from s3_connector import S3Connector
                            server.sentiment_pipeline.s3_connector = S3Connector()
                            print("✅ S3 connector reinitialized")
                        except Exception as e:
                            print(f"⚠️ S3 connector reinit failed: {e}")
                
                # 3. MySQL 연결 정리 (유지)
                if hasattr(server, 'mysql_connector'):
                    server.mysql_connector.cleanup_idle_connections()
                
                # 4. 전체 임시 파일 정리
                server._cleanup_all_temp_files()
                
                # 5. 강제 가비지 컬렉션
                import gc
                gc.collect()
                
                # 6. 정리 후 상태 확인
                final_handles = monitor.check_current()
                print(f"📊 File handles after {platform.upper()} cleanup: {final_handles}")
                
                # 7. 정리가 제대로 안 되었다면 강제 정리
                if final_handles > 10:
                    print("⚠️ Handles still high, performing aggressive cleanup...")
                    server.force_emergency_cleanup()
                    
                    # 재확인
                    emergency_handles = monitor.check_current()
                    print(f"📊 File handles after emergency cleanup: {emergency_handles}")

            except Exception as e:
                print(f"💥 Platform {platform} error: {e}")
                import traceback
                traceback.print_exc()
                
                # 오류 발생 시에도 정리 시도
                try:
                    server.force_emergency_cleanup()
                except:
                    pass
                continue
                
    finally:
        # 최종 정리
        monitor.report_final()
        server.cleanup()

if __name__ == "__main__":
    main()