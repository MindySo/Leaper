import chromadb
import json
import boto3
import pickle
import gzip
import os
from datetime import datetime
from sentence_transformers import SentenceTransformer
from typing import List, Dict, Any
from openai import OpenAI
import requests
import boto3
from typing import Dict, Any, List
from sentence_transformers import SentenceTransformer
from openai import OpenAI  # Fixed: Added missing import

class InstagramVectorDBManager:
    def __init__(self, s3_bucket: str, gms_api_key: str, aws_access_key_id: str = None, aws_secret_access_key: str = None, aws_region: str = 'us-east-1'):
        # AWS S3 클라이언트 설정
        if aws_access_key_id and aws_secret_access_key:
            self.s3_client = boto3.client(
                's3',
                aws_access_key_id=aws_access_key_id,
                aws_secret_access_key=aws_secret_access_key,
                region_name=aws_region
            )
        else:
            # 환경변수나 IAM 역할에서 자격증명 사용
            self.s3_client = boto3.client('s3', region_name=aws_region)
        
        self.s3_bucket = s3_bucket
        self.embedding_model = SentenceTransformer('jhgan/ko-sroberta-multitask')
        self.openai_api_key = gms_api_key  # GMS API 키로 사용
        
        # 로컬 임시 디렉토리
        self.local_temp_dir = "/tmp/vector_dbs"
        os.makedirs(self.local_temp_dir, exist_ok=True)
    
    def process_instagram_data(self, json_data: Dict[str, Any]) -> str:
        """
        Instagram JSON 데이터를 처리하여 벡터DB 업데이트 및 요약 생성
        """
        account_id = json_data["accountId"]
        content_id = json_data["contentId"]
        content_url = json_data["contentUrl"]
        comments = json_data["comments"]
        crawled_at = json_data["crawledAt"]
        
        print(f"Processing account {account_id}, content {content_id}")
        
        # 1. 벡터 DB 로드 또는 생성
        collection = self.get_or_create_vectordb(account_id)
        
        # 2. 새 댓글들을 벡터 DB에 추가
        self.add_comments_to_vectordb(collection, comments, content_id, content_url, crawled_at)
        
        # 3. 벡터 DB를 S3에 저장
        self.save_vectordb_to_s3(account_id, collection)
        
        # 4. 계정 요약 생성
        summary = self.generate_account_summary(collection, account_id)
        
        return summary
    
    def get_or_create_vectordb(self, account_id: int):
        """
        계정의 벡터 DB를 로드하거나 새로 생성
        """
        s3_key = f"vector_dbs/account_{account_id}.gz"
        local_path = f"{self.local_temp_dir}/account_{account_id}"
        
        try:
            # S3에서 기존 벡터 DB 다운로드 시도
            print(f"Attempting to load existing vector DB for account {account_id}")
            self.s3_client.download_file(self.s3_bucket, s3_key, f"{local_path}.gz")
            
            # 압축 해제 후 로드
            with gzip.open(f"{local_path}.gz", 'rb') as f:
                db_data = pickle.load(f)
            
            # ChromaDB 클라이언트 생성
            client = chromadb.PersistentClient(path=local_path)
            collection = client.get_or_create_collection(
                name=f"account_{account_id}",
                metadata={"account_id": account_id}
            )
            
            # 기존 데이터 복원
            if db_data and db_data.get('ids'):
                collection.add(
                    ids=db_data['ids'],
                    embeddings=db_data['embeddings'],
                    documents=db_data['documents'],
                    metadatas=db_data['metadatas']
                )
            
            print(f"Loaded existing vector DB with {collection.count()} items")
            
        except Exception as e:
            # 벡터 DB가 없거나 S3 접근 실패 시 새로 생성
            print(f"Creating new vector DB for account {account_id} (reason: {e})")
            
            # 로컬에 기존 파일이 있는지 확인
            local_gz_path = f"{local_path}.gz"
            if os.path.exists(local_gz_path):
                try:
                    print(f"Found local backup, attempting to load...")
                    with gzip.open(local_gz_path, 'rb') as f:
                        db_data = pickle.load(f)
                    
                    client = chromadb.PersistentClient(path=local_path)
                    collection = client.get_or_create_collection(
                        name=f"account_{account_id}",
                        metadata={"account_id": account_id}
                    )
                    
                    if db_data and db_data.get('ids'):
                        collection.add(
                            ids=db_data['ids'],
                            embeddings=db_data['embeddings'],
                            documents=db_data['documents'],
                            metadatas=db_data['metadatas']
                        )
                        print(f"Loaded from local backup with {collection.count()} items")
                        return collection
                except Exception as local_error:
                    print(f"Local backup also failed: {local_error}")
            
            # 완전히 새로운 DB 생성
            client = chromadb.PersistentClient(path=local_path)
            collection = client.get_or_create_collection(
                name=f"account_{account_id}",
                metadata={"account_id": account_id}
            )
        
        return collection
    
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
        벡터 DB를 S3에 압축 저장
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
            
            # S3에 업로드 시도
            try:
                s3_key = f"vector_dbs/account_{account_id}.gz"
                self.s3_client.upload_file(local_gz_path, self.s3_bucket, s3_key)
                print(f"Saved vector DB to S3: {s3_key}")
            except Exception as s3_error:
                print(f"Warning: Could not save to S3 ({s3_error}), keeping local copy at: {local_gz_path}")
                return  # Keep local file if S3 upload fails
            
            # 로컬 임시 파일 정리 (S3 업로드 성공 시에만)
            if os.path.exists(local_gz_path):
                os.remove(local_gz_path)
            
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
- 총 댓글 수: {total_count}개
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
총 댓글 수: {total_count}개
분석 일시: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}

{summary}
"""
            print(summary_prompt)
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
        print(headers)        
        data = {
            "model": "gpt-5-mini",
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