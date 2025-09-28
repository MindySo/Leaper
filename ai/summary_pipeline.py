import chromadb
import pickle
import gzip
import os
from datetime import datetime
from sentence_transformers import SentenceTransformer
from typing import List, Dict, Any
from typing import Dict, Any, List
from sentence_transformers import SentenceTransformer
from s3_connector import S3Connector  # s3_connector 모듈 사용
from dotenv import load_dotenv

load_dotenv()  # .env 파일 로드

class InstagramVectorDBManager:
    def __init__(self, s3_bucket: str, gms_api_key: str, aws_access_key_id: str = None, aws_secret_access_key: str = None, aws_region: str = 'us-east-1'):
        # S3 커넥터 초기화 - 기존 s3_connector.py 사용
        self.s3_connector = S3Connector(
            aws_access_key=aws_access_key_id,
            aws_secret_key=aws_secret_access_key,
            region=aws_region
        )
        
        self.s3_bucket = s3_bucket
        self.embedding_model = SentenceTransformer('jhgan/ko-sroberta-multitask')
        self.openai_api_key = os.getenv('GMS_API_KEY')  # GMS API 키로 사용
        self._chroma_clients = {}  # ChromaDB 클라이언트들 추적
        self._active_collections = {}  # 활성 컬렉션들 추적
        # 로컬 임시 디렉토리
        self.local_temp_dir = "/tmp/vector_dbs"
        os.makedirs(self.local_temp_dir, exist_ok=True)
        
        print(f"✅ InstagramVectorDBManager initialized with S3 bucket: {s3_bucket}")
    
    def get_or_create_vectordb(self, account_id: int):
        """계정의 벡터 DB를 로드하거나 새로 생성 - 파일 디스크립터 누수 방지 강화"""
        s3_key = f"vector_dbs/account_{account_id}.gz"
        local_path = f"{self.local_temp_dir}/account_{account_id}"
        local_gz_path = f"{local_path}.gz"
        
        try:
            # 기존 컬렉션이 있다면 재사용
            if account_id in self._active_collections:
                print(f"Reusing existing collection for account {account_id}")
                return self._active_collections[account_id]
            
            # S3에서 기존 벡터 DB 다운로드 시도
            print(f"Attempting to load existing vector DB for account {account_id}")
            
            if self.s3_connector.download_file(self.s3_bucket, s3_key, local_gz_path):
                # 압축 해제 후 로드
                with gzip.open(local_gz_path, 'rb') as f:
                    db_data = pickle.load(f)
                
                # 고유한 로컬 경로 생성 (충돌 방지)
                import uuid
                unique_id = str(uuid.uuid4())
                unique_local_path = f"{local_path}_{unique_id}"
                
                # ChromaDB 클라이언트 생성 및 추적
                client = chromadb.PersistentClient(path=unique_local_path)
                self._chroma_clients[account_id] = client
                
                collection = client.get_or_create_collection(
                    name=f"account_{account_id}",
                    metadata={"account_id": account_id, "unique_id": unique_id}
                )
                self._active_collections[account_id] = collection
                
                # 기존 데이터 복원
                if db_data and db_data.get('ids'):
                    collection.add(
                        ids=db_data['ids'],
                        embeddings=db_data['embeddings'],
                        documents=db_data['documents'],
                        metadatas=db_data['metadatas']
                    )
                
                print(f"Loaded existing vector DB with {collection.count()} items")
                
                # 임시 파일 즉시 정리
                self._safe_remove_file(local_gz_path)
                
                return collection
            else:
                raise Exception("Vector DB file not found in S3")
                
        except Exception as e:
            # 벡터 DB가 없거나 S3 접근 실패 시 새로 생성
            print(f"Creating new vector DB for account {account_id} (reason: {e})")
            
            # 기존 리소스 정리
            self.cleanup_account_resources(account_id)
            
            # 고유한 로컬 경로 생성
            import uuid
            unique_id = str(uuid.uuid4())
            unique_local_path = f"{local_path}_{unique_id}"
            
            # 완전히 새로운 DB 생성
            client = chromadb.PersistentClient(path=unique_local_path)
            self._chroma_clients[account_id] = client
            
            collection = client.get_or_create_collection(
                name=f"account_{account_id}",
                metadata={"account_id": account_id, "unique_id": unique_id}
            )
            self._active_collections[account_id] = collection
            print(f"Created new vector DB for account {account_id}")
        
        return collection
    
    def _safe_remove_file(self, file_path):
        """안전한 파일 삭제 - 여러 번 시도"""
        import time
        
        for attempt in range(5):  # 최대 5번 시도
            try:
                if os.path.exists(file_path):
                    os.remove(file_path)
                    return True
            except PermissionError:
                if attempt < 4:
                    time.sleep(0.5 * (attempt + 1))  # 지수적 백오프
                    continue
                else:
                    print(f"Warning: Failed to remove {file_path} after 5 attempts")
                    return False
            except Exception as e:
                print(f"Warning: Error removing {file_path}: {e}")
                return False
        return False

    def cleanup_account_resources(self, account_id):
        """특정 계정의 리소스만 정리 - 통합된 버전"""
        try:
            # 컬렉션 정리
            if account_id in self._active_collections:
                try:
                    collection = self._active_collections.pop(account_id)
                    del collection
                except Exception as e:
                    print(f"Warning: Collection cleanup error for {account_id}: {e}")
            
            # 클라이언트 정리
            if account_id in self._chroma_clients:
                try:
                    client = self._chroma_clients.pop(account_id)
                    if hasattr(client, '_client'):
                        try:
                            client._client.reset()
                        except:
                            pass
                    del client
                except Exception as e:
                    print(f"Warning: Client cleanup error for {account_id}: {e}")
            
            # 해당 계정의 로컬 파일들 정리
            self._cleanup_account_files(account_id)
            
            print(f"Cleaned up resources for account {account_id}")
            
        except Exception as e:
            print(f"Warning: Account resource cleanup error for {account_id}: {e}")

    def _cleanup_account_files(self, account_id):
        """계정별 로컬 파일 정리"""
        try:
            import glob
            import shutil
            
            pattern = f"{self.local_temp_dir}/account_{account_id}*"
            for path in glob.glob(pattern):
                try:
                    if os.path.isdir(path):
                        shutil.rmtree(path, ignore_errors=True)
                    else:
                        os.remove(path)
                except:
                    pass
                    
        except Exception as e:
            print(f"Warning: Account files cleanup error for {account_id}: {e}")

    def cleanup_all_resources(self):
        """모든 리소스 정리 - 통합된 메인 메소드"""
        try:
            print("🔧 Cleaning all vector manager resources...")
            
            # 모든 계정 리소스 정리
            for account_id in list(self._active_collections.keys()):
                self.cleanup_account_resources(account_id)
            
            # 딕셔너리 초기화
            self._active_collections.clear()
            self._chroma_clients.clear()
            
            # 전체 임시 파일 정리
            self._cleanup_all_temp_files()
            
            # S3 커넥터 정리
            if hasattr(self, 's3_connector'):
                self.s3_connector.cleanup_temp_files()
            
            # 가비지 컬렉션
            import gc
            gc.collect()
            
            print("✅ All vector manager resources cleaned")
            
        except Exception as e:
            print(f"Warning: Vector manager cleanup error: {e}")

    def _cleanup_all_temp_files(self):
        """모든 임시 파일 정리 - 통합된 버전"""
        try:
            import shutil
            import time
            
            if os.path.exists(self.local_temp_dir):
                # 임시 디렉토리 전체 재생성으로 간소화
                try:
                    shutil.rmtree(self.local_temp_dir, ignore_errors=True)
                    time.sleep(0.5)
                    os.makedirs(self.local_temp_dir, exist_ok=True)
                    print(f"✅ Recreated temp directory: {self.local_temp_dir}")
                except Exception as e:
                    print(f"Warning: Cannot recreate temp directory: {e}")
                    
        except Exception as e:
            print(f"Warning: Temp directory cleanup error: {e}")

    def force_close_all_resources(self):
        """모든 리소스 강제 종료 - 간소화된 버전"""
        try:
            print("🔧 Force closing all vector resources...")
            
            # 모든 컬렉션과 클라이언트 강제 해제
            for account_id in list(self._active_collections.keys()):
                try:
                    collection = self._active_collections.pop(account_id, None)
                    if collection and hasattr(collection, '_client'):
                        collection._client = None
                    del collection
                except:
                    pass
            
            for account_id in list(self._chroma_clients.keys()):
                try:
                    client = self._chroma_clients.pop(account_id, None)
                    if client:
                        if hasattr(client, '_server'):
                            try:
                                client._server.stop()
                            except:
                                pass
                        if hasattr(client, '_client'):
                            try:
                                client._client.reset()
                            except:
                                pass
                        del client
                except:
                    pass
            
            # 딕셔너리 완전 초기화
            self._active_collections.clear()
            self._chroma_clients.clear()
            
            # 강제 가비지 컬렉션
            import gc
            for i in range(5):
                collected = gc.collect()
                if collected == 0 and i > 2:
                    break
            
            print("✅ All vector resources force closed")
            
        except Exception as e:
            print(f"Warning: Force close error: {e}")

    def force_close_chromadb_resources(self):
        """ChromaDB 리소스 강제 종료"""
        try:
            print("🔧 Force closing ChromaDB resources...")
            
            # 모든 컬렉션 정리
            for account_id in list(self._active_collections.keys()):
                self.cleanup_account_resources(account_id)
            
            # 딕셔너리 초기화
            self._active_collections.clear()
            self._chroma_clients.clear()
            
            # 가비지 컬렉션 강제 실행
            import gc
            gc.collect()
            
            print("✅ ChromaDB resources force closed")
            
        except Exception as e:
            print(f"Warning: Force cleanup error: {e}")


    def add_comments_to_vectordb(self, collection, comments: List[Dict], 
                                content_id: int, content_url: str, crawled_at: str):
        """
        새 댓글들을 벡터 DB에 추가
        """
        if not comments:
            print("No comments to add")
            return
        
        # 중복 확인을 위해 기존 ID들 조회
        try:
            existing_data = collection.get()
            existing_ids = set(existing_data['ids']) if existing_data['ids'] else set()
        except:
            existing_ids = set()
        
        new_comments = []
        new_embeddings = []
        new_metadatas = []
        new_ids = []
        
        for comment in comments:
            comment_id = f"content_{content_id}_comment_{comment['externalCommentId']}"
            
            # 중복 댓글 스킵
            if comment_id in existing_ids:
                print(f"Skipping duplicate comment: {comment_id}")
                continue
            
            # 댓글 텍스트 전처리
            comment_text = comment['text'].strip()
            if len(comment_text) < 5:  # 너무 짧은 댓글 스킵
                continue
            
            new_comments.append(comment_text)
            new_metadatas.append({
                "content_id": content_id,
                "content_url": content_url,
                "author": comment['accountNickname'],
                "external_comment_id": comment['externalCommentId'],
                "likes_count": comment['likesCount'],
                "published_at": comment['publishedAt'],
                "crawled_at": crawled_at,
                "added_to_db_at": datetime.now().isoformat()
            })
            new_ids.append(comment_id)
        
        if not new_comments:
            print("No new comments to add")
            return
        
        # 임베딩 생성
        print(f"Generating embeddings for {len(new_comments)} new comments")
        embeddings = self.embedding_model.encode(new_comments)
        new_embeddings = [emb.tolist() for emb in embeddings]
        
        # 벡터 DB에 추가
        collection.add(
            ids=new_ids,
            embeddings=new_embeddings,
            documents=new_comments,
            metadatas=new_metadatas
        )
        
        print(f"Added {len(new_comments)} new comments to vector DB")
    
    def save_vectordb_to_s3(self, account_id: int, collection):
        """
        벡터 DB를 S3에 압축 저장 - s3_connector 사용
        """
        try:
            # 컬렉션 데이터 추출
            data = collection.get()
            
            db_data = {
                'ids': data['ids'],
                'embeddings': data['embeddings'],
                'documents': data['documents'],
                'metadatas': data['metadatas'],
                'saved_at': datetime.now().isoformat(),
                'total_count': len(data['ids']) if data['ids'] else 0
            }
            
            # 압축해서 로컬에 저장
            local_gz_path = f"{self.local_temp_dir}/account_{account_id}.gz"
            with gzip.open(local_gz_path, 'wb') as f:
                pickle.dump(db_data, f, protocol=pickle.HIGHEST_PROTOCOL)
            
            # S3에 업로드 시도 - s3_connector 사용
            try:
                s3_key = f"vector_dbs/account_{account_id}.gz"
                if self.s3_connector.upload_file(local_gz_path, self.s3_bucket, s3_key):
                    print(f"Saved vector DB to S3: {s3_key}")
                    
                    # S3 업로드 성공 시 로컬 임시 파일 정리
                    if os.path.exists(local_gz_path):
                        os.remove(local_gz_path)
                else:
                    print(f"Warning: Could not save to S3, keeping local copy at: {local_gz_path}")
            except Exception as s3_error:
                print(f"Warning: Could not save to S3 ({s3_error}), keeping local copy at: {local_gz_path}")
                return  # Keep local file if S3 upload fails
            
        except Exception as e:
            print(f"Error saving vector DB: {e}")
    
    def generate_account_summary(self, collection, account_id: int) -> str:
        """
        댓글 데이터 특성에 맞는 다층적 분석으로 계정 요약 생성
        """
        try:
            # 전체 댓글 수 확인
            total_count = collection.count()
            
            if total_count < 10:
                return f"계정 {account_id}: 분석하기에 댓글이 부족합니다 ({total_count}개)"
            
            # 전체 댓글 데이터 가져오기
            all_data = collection.get()
            comments = all_data['documents']
            metadatas = all_data['metadatas']
            
            # 방법 1: 클러스터링 기반 대표 댓글 선택
            representative_comments = self.get_representative_comments(comments)
            
            # 방법 2: 감정/특성 기반 분류
            categorized_comments = self.categorize_comments(comments, metadatas)
            
            # 방법 3: 시간 기반 트렌드 분석
            temporal_analysis = self.analyze_temporal_trends(comments, metadatas)
            
            # 최종 요약용 댓글 선별
            selected_comments = (
                representative_comments[:15] +  # 대표 댓글
                categorized_comments['high_engagement'][:10] +  # 인기 댓글
                categorized_comments['recent'][:10] +  # 최신 댓글
                categorized_comments['questions'][:5]  # 질문/문의
            )
            
            # 중복 제거
            unique_comments = list(set(selected_comments))[:40]
            
            # 통계 정보와 함께 LLM 요약 생성
            summary_prompt = f"""Instagram 계정 {account_id}의 댓글 분석 결과:

📊 통계 요약:
- 이 댓글 수: {total_count}개
- 평균 좋아요: {categorized_comments['avg_likes']:.1f}개
- 주요 시간대: {temporal_analysis['peak_hours']}
- 활동 기간: {temporal_analysis['date_range']}

💬 대표적인 댓글들:
{chr(10).join(unique_comments[:25])}

📈 참여도 높은 댓글:
{chr(10).join(categorized_comments['high_engagement'][:10])}

❓ 질문/문의사항:
{chr(10).join(categorized_comments['questions'][:5])}

위 분석을 바탕으로 이 Instagram 계정의 특성을 요약해주세요:
1. 주요 콘텐츠 특성과 팔로워 관심사
2. 팔로워 참여 패턴과 반응
3. 주요 피드백 및 개선점

4-6문장으로 간결하게 요약해주세요."""
            
            # GMS API 호출
            summary = self.call_gms_api(summary_prompt)
            
            # 요약에 메타 정보 추가
            final_summary = f"""
            === Instagram 계정 {account_id} 분석 요약 ===
            이 댓글 수: {total_count}개
            분석 일시: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}

            {summary}
            """
            print(f"Generated summary for account {account_id}")
            return final_summary
            
        except Exception as e:
            print(f"Error generating summary: {e}")
            return f"계정 {account_id} 요약 생성 중 오류 발생: {str(e)}"

    def call_gms_api(self, prompt: str) -> str:
        """
        GMS API를 호출하여 요약 생성
        """
        import requests
        import json
        
        url = "https://gms.ssafy.io/gmsapi/api.openai.com/v1/chat/completions"
        
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.openai_api_key}"  # GMS_KEY로 사용
        }
        
        data = {
            "model": "gpt-5-nano",
            "messages": [
                {
                    "role": "developer",
                    "content": "Answer in Korean"
                },
                {
                    "role": "user", 
                    "content": prompt
                }
            ]
        }
        
        try:
            response = requests.post(url, headers=headers, json=data, timeout=60)
            response.raise_for_status()
            
            result = response.json()
            
            if "choices" in result and len(result["choices"]) > 0:
                return result["choices"][0]["message"]["content"]
            else:
                raise Exception(f"Unexpected API response format: {result}")
                
        except requests.exceptions.RequestException as e:
            print(f"GMS API request failed: {e}")
            return f"요약 생성 실패 - API 호출 오류: {str(e)}"
        except json.JSONDecodeError as e:
            print(f"Failed to parse GMS API response: {e}")
            return f"요약 생성 실패 - 응답 파싱 오류: {str(e)}"
        except Exception as e:
            print(f"Unexpected error calling GMS API: {e}")
            return f"요약 생성 실패 - 예상치 못한 오류: {str(e)}"
    
    def get_representative_comments(self, comments: List[str]) -> List[str]:
        """클러스터링으로 대표적인 댓글들 선택"""
        try:
            from sklearn.cluster import KMeans
            import numpy as np
        except ImportError:
            print("scikit-learn not available, returning random sample")
            return comments[:10] if len(comments) > 10 else comments
        
        if len(comments) < 10:
            return comments
        
        # 임베딩 생성
        embeddings = self.embedding_model.encode(comments)
        
        # 클러스터 개수 동적 결정 (댓글 수에 따라)
        n_clusters = min(8, max(3, len(comments) // 20))
        
        # K-means 클러스터링
        kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
        cluster_labels = kmeans.fit_predict(embeddings)
        
        # 각 클러스터에서 중심에 가장 가까운 댓글 선택
        representative = []
        for i in range(n_clusters):
            cluster_indices = np.where(cluster_labels == i)[0]
            if len(cluster_indices) == 0:
                continue
            
            cluster_embeddings = embeddings[cluster_indices]
            cluster_center = kmeans.cluster_centers_[i]
            
            # 중심과 가장 가까운 댓글 찾기
            distances = np.linalg.norm(cluster_embeddings - cluster_center, axis=1)
            closest_idx = cluster_indices[np.argmin(distances)]
            representative.append(comments[closest_idx])
        
        return representative
    
    def categorize_comments(self, comments: List[str], metadatas: List[Dict]) -> Dict:
        """댓글을 특성별로 분류"""
        import re
        from datetime import datetime
        
        high_engagement = []  # 좋아요 많은 댓글
        questions = []        # 질문 댓글
        recent = []          # 최신 댓글
        total_likes = 0
        
        # 댓글과 메타데이터를 함께 처리
        comment_data = list(zip(comments, metadatas))
        
        # 좋아요 기준 정렬
        sorted_by_likes = sorted(comment_data, 
                               key=lambda x: x[1].get('likes_count', 0), 
                               reverse=True)
        
        # 시간 기준 정렬  
        sorted_by_time = sorted(comment_data,
                              key=lambda x: x[1].get('published_at', ''),
                              reverse=True)
        
        for comment, metadata in comment_data:
            likes_count = metadata.get('likes_count', 0)
            total_likes += likes_count
            
            # 좋아요 많은 댓글 (상위 30%)
            if likes_count > 0:
                high_engagement.append(comment)
            
            # 질문 패턴 감지
            if any(pattern in comment for pattern in ['?', '？', '궁금', '문의', '질문', '어떻게', '왜', '언제']):
                questions.append(comment)
        
        # 최신 댓글 (상위 30%)
        recent = [comment for comment, _ in sorted_by_time[:len(comments)//3]]
        
        return {
            'high_engagement': high_engagement[:15],
            'questions': questions[:10], 
            'recent': recent[:15],
            'avg_likes': total_likes / len(comments) if comments else 0
        }
    
    def analyze_temporal_trends(self, comments: List[str], metadatas: List[Dict]) -> Dict:
        """시간대별 활동 패턴 분석"""
        from collections import Counter
        from datetime import datetime
        
        hours = []
        dates = []
        
        for metadata in metadatas:
            published_at = metadata.get('published_at', '')
            if published_at:
                try:
                    # Handle different datetime formats
                    if published_at.endswith('Z'):
                        dt = datetime.fromisoformat(published_at.replace('Z', '+00:00'))
                    elif '+' in published_at or published_at.endswith('UTC'):
                        dt = datetime.fromisoformat(published_at.replace('UTC', ''))
                    else:
                        dt = datetime.fromisoformat(published_at)
                    
                    hours.append(dt.hour)
                    dates.append(dt.date())
                except Exception as e:
                    print(f"Error parsing datetime {published_at}: {e}")
                    continue
        
        if not hours:
            return {'peak_hours': '정보 없음', 'date_range': '정보 없음'}
        
        # 가장 활발한 시간대 찾기
        hour_counts = Counter(hours)
        peak_hour = hour_counts.most_common(1)[0][0] if hour_counts else 0
        
        # 활동 기간
        if dates:
            min_date = min(dates)
            max_date = max(dates)
            date_range = f"{min_date} ~ {max_date}"
        else:
            date_range = "정보 없음"
        
        return {
            'peak_hours': f"{peak_hour}시경",
            'date_range': date_range
        }

    # Content 기반 처리를 위한 새 메소드들
    def get_content_based_collection_name(self, content_id):
        """Content ID 기반 컬렉션 이름 생성"""
        return f"content_{content_id}"

    def create_content_collection(self, content_id):
        """Content별 새 컬렉션 생성"""
        collection_name = self.get_content_based_collection_name(content_id)
        local_path = f"{self.local_temp_dir}/{collection_name}"
        
        try:
            client = chromadb.PersistentClient(path=local_path)
            collection = client.get_or_create_collection(
                name=collection_name,
                metadata={"content_id": content_id}
            )
            print(f"Created new collection for content {content_id}")
            return collection
        except Exception as e:
            print(f"Error creating content collection: {e}")
            return None

    def load_content_vector_db_from_s3(self, content_id, crawled_date):
        """Content별 벡터 DB를 S3에서 로드 - s3_connector 사용"""
        date_str = crawled_date.replace('-', '') if isinstance(crawled_date, str) else crawled_date.strftime('%Y%m%d')
        s3_key = f"vector_dbs/content_{content_id}_{date_str}.gz"
        local_path = f"{self.local_temp_dir}/content_{content_id}_{date_str}"
        local_gz_path = f"{local_path}.gz"
        
        try:
            print(f"Loading content vector DB: {s3_key}")
            
            if self.s3_connector.download_file(self.s3_bucket, s3_key, local_gz_path):
                with gzip.open(local_gz_path, 'rb') as f:
                    db_data = pickle.load(f)
                
                client = chromadb.PersistentClient(path=local_path)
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
                
                print(f"Loaded content vector DB with {collection.count()} items")
                
                # 임시 파일 정리
                if os.path.exists(local_gz_path):
                    os.remove(local_gz_path)
                
                return collection
            else:
                raise Exception("Content vector DB file not found in S3")
                
        except Exception as e:
            print(f"Content vector DB not found or error loading: {e}")
            return self.create_content_collection(content_id)

    def save_content_vector_db_to_s3(self, content_id, collection, crawled_date):
        """Content별 벡터 DB를 날짜와 함께 S3에 저장 - s3_connector 사용"""
        try:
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
            
            date_str = crawled_date.replace('-', '') if isinstance(crawled_date, str) else crawled_date.strftime('%Y%m%d')
            local_gz_path = f"{self.local_temp_dir}/content_{content_id}_{date_str}.gz"
            
            with gzip.open(local_gz_path, 'wb') as f:
                pickle.dump(db_data, f, protocol=pickle.HIGHEST_PROTOCOL)
            
            s3_key = f"vector_dbs/content_{content_id}_{date_str}.gz"
            
            if self.s3_connector.upload_file(local_gz_path, self.s3_bucket, s3_key):
                print(f"Saved content vector DB to S3: {s3_key}")
                
                # S3 업로드 성공 시 로컬 파일 정리
                if os.path.exists(local_gz_path):
                    os.remove(local_gz_path)
                return True
            else:
                print(f"Failed to save content vector DB to S3")
                return False
                
        except Exception as e:
            print(f"Error saving content vector DB: {e}")
            return False

    def generate_content_summary_from_vectordb(self, collection, content_id):
        """벡터 DB 질의를 통한 컨텐츠 요약 생성"""
        try:
            total_count = collection.count()
            
            if total_count < 5:
                return f"Content {content_id}: 분석하기에 댓글이 부족합니다 ({total_count}개)"
            
            # 전체 댓글 데이터 가져오기
            all_data = collection.get()
            comments = all_data['documents']
            metadatas = all_data['metadatas']
            
            # 대표 댓글 선별
            representative_comments = self.get_representative_comments(comments)
            categorized_comments = self.categorize_comments(comments, metadatas)
            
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
            
            summary = self.call_gms_api(summary_prompt)
            
            final_summary = f"Content {content_id} 분석 요약 (총 {total_count}개 댓글): {summary}"
            
            print(f"Generated content summary for {content_id}")
            return final_summary
            
        except Exception as e:
            print(f"Error generating content summary: {e}")
            return f"Content {content_id} 요약 생성 중 오류 발생: {str(e)}"

    def process_content_data_with_vectordb(self, json_data: Dict[str, Any]) -> tuple:
        """컨텐츠 데이터 처리하여 벡터DB 업데이트 및 요약 생성 (튜플 반환)"""
        content_id = json_data["contentId"]
        comments = json_data["comments"]
        crawled_at = json_data["crawledAt"]
        
        print(f"Processing content {content_id} with vector DB")
        
        # 벡터 DB 로드 또는 생성
        collection = self.load_content_vector_db_from_s3(content_id, crawled_at.split('T')[0])
        
        # 새 댓글들을 벡터 DB에 추가
        self.add_comments_to_vectordb(collection, comments, content_id, '', crawled_at)
        
        # 벡터 DB를 S3에 저장
        self.save_content_vector_db_to_s3(content_id, collection, crawled_at.split('T')[0])
        
        # 컨텐츠 요약 생성
        summary = self.generate_content_summary_from_vectordb(collection, content_id)
        
        return collection, summary

    def list_vector_dbs_in_s3(self, prefix="vector_dbs/"):
        """S3에서 벡터 DB 파일 목록 조회"""
        try:
            return self.s3_connector.list_objects(self.s3_bucket, prefix)
        except Exception as e:
            print(f"Failed to list vector DBs in S3: {e}")
            return []

    def delete_vector_db_from_s3(self, s3_key):
        """S3에서 벡터 DB 파일 삭제"""
        try:
            return self.s3_connector.delete_object(self.s3_bucket, s3_key)
        except Exception as e:
            print(f"Failed to delete vector DB from S3: {e}")
            return False

    def get_vector_db_info_from_s3(self, s3_key):
        """S3에서 벡터 DB 파일 정보 조회"""
        try:
            return self.s3_connector.get_object_info(self.s3_bucket, s3_key)
        except Exception as e:
            print(f"Failed to get vector DB info from S3: {e}")
            return None

    def cleanup_local_temp_files(self):
        """로컬 임시 파일들 정리 - 파일 디스크립터 누수 방지 강화"""
        try:
            print("🧹 Starting aggressive temp file cleanup...")
            
            # 1. ChromaDB 리소스 강제 종료
            self.force_close_chromadb_resources()
            
            # 2. 잠시 대기 (파일 핸들 해제 시간 확보)
            import time
            time.sleep(1)
            
            # 3. 임시 디렉토리 정리
            if os.path.exists(self.local_temp_dir):
                import shutil
                import glob
                
                # 개별 파일/디렉토리별로 여러 번 시도
                for pattern in [f"{self.local_temp_dir}/*", f"{self.local_temp_dir}/*/*"]:
                    for path in glob.glob(pattern):
                        for attempt in range(3):
                            try:
                                if os.path.isdir(path):
                                    shutil.rmtree(path, ignore_errors=True)
                                else:
                                    if os.path.exists(path):
                                        os.remove(path)
                                break
                            except (PermissionError, OSError) as e:
                                if attempt < 2:
                                    time.sleep(0.5)
                                    continue
                                else:
                                    print(f"Warning: Cannot remove {path}: {e}")
                                    break
                
                # 최종적으로 전체 디렉토리 재생성 시도
                try:
                    shutil.rmtree(self.local_temp_dir, ignore_errors=True)
                    time.sleep(0.5)
                    os.makedirs(self.local_temp_dir, exist_ok=True)
                    print(f"✅ Recreated temp directory: {self.local_temp_dir}")
                except Exception as e:
                    print(f"Warning: Cannot recreate temp directory: {e}")
                    
            # 4. S3 커넥터 임시 파일 정리
            if hasattr(self, 's3_connector'):
                self.s3_connector.cleanup_temp_files()
            
            print("✅ Aggressive temp file cleanup completed")
                
        except Exception as e:
            print(f"Warning: Temp file cleanup error: {e}")

    def __del__(self):
        """소멸자에서 리소스 정리"""
        try:
            self.force_close_chromadb_resources()
            self.cleanup_local_temp_files()
        except:
            pass