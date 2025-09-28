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
        오늘(또는 지정된 날짜) S3에 수집된 댓글 파일 목록과 content_id, platform_account_id 추출 - 파일 핸들 관리 강화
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
            temp_files_created = []  # 임시 파일 추적

            s3_prefix = f"raw_data/{platform}/comment/{year}/{month}/{day}/"
            
            print(f"🔍 Searching in: {s3_prefix}")
            
            # 해당 날짜의 파일 목록 조회
            objects = self.s3_connector.list_objects(bucket_name, s3_prefix)

            for obj_key in objects:
                if obj_key.endswith('.json'):
                    local_temp_file = f"temp_read_{target_date.strftime('%Y%m%d')}_{hash(obj_key) % 10000}.json"
                    temp_files_created.append(local_temp_file)
                    
                    try:
                        if self.s3_connector.download_file(bucket_name, obj_key, local_temp_file):
                            try:
                                # 명시적 파일 핸들 관리 - with 문 사용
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
                                        
                                        # platform_account_id 업데이트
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
                                
                            except json.JSONDecodeError as e:
                                print(f"⚠️ JSON decode error in {obj_key}: {e}")
                                continue
                            finally:
                                # 즉시 임시 파일 삭제 - 여러 번 시도
                                self._safe_remove_temp_file(local_temp_file, temp_files_created)
                                    
                        else:
                            print(f"⚠️ Failed to download {obj_key}")
                            continue
                            
                    except Exception as e:
                        print(f"⚠️ Error processing {obj_key}: {e}")
                        # 오류 발생 시에도 임시 파일 정리
                        self._safe_remove_temp_file(local_temp_file, temp_files_created)
                        continue
            
            # 남은 임시 파일들 강제 정리
            self._cleanup_remaining_temp_files(temp_files_created)
            
            # S3 커넥터의 임시 파일도 정리
            self.s3_connector.cleanup_temp_files()
            
            print(f"📊 Found comment files for {len(content_files)} contents")
            
            return content_files
            
        except Exception as e:
            print(f"ERROR: Getting today's comment files - {e}")
            return {}

    def _safe_remove_temp_file(self, temp_file, temp_files_list):
        """안전한 임시 파일 삭제"""
        import time
        
        for attempt in range(3):
            try:
                if os.path.exists(temp_file):
                    os.remove(temp_file)
                if temp_file in temp_files_list:
                    temp_files_list.remove(temp_file)
                return True
            except (PermissionError, OSError) as e:
                if attempt < 2:
                    time.sleep(0.3)
                    # 가비지 컬렉션으로 파일 핸들 해제 시도
                    import gc
                    gc.collect()
                    continue
                else:
                    print(f"Warning: Failed to clean temp file {temp_file}: {e}")
                    return False
            except Exception as e:
                print(f"Warning: Error during temp file cleanup {temp_file}: {e}")
                return False

    def _cleanup_remaining_temp_files(self, temp_files_list):
        """남은 임시 파일들 강제 정리"""
        for temp_file in temp_files_list[:]:  # 복사본으로 순회
            self._safe_remove_temp_file(temp_file, temp_files_list)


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
        """특정 content의 모든 댓글 데이터 로드 - 파일 핸들 관리 강화"""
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
                                    # JSON 파일 읽기 - 명시적 파일 핸들 관리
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
                            finally:
                                # 즉시 임시 파일 삭제
                                self._safe_remove_temp_file(local_temp_file, temp_files_created)
                    
                    # 다음 날짜로
                    current_date += timedelta(days=1)
                    
            finally:
                # 남은 임시 파일들 정리 (예외 상황 대비)
                self._cleanup_remaining_temp_files(temp_files_created)
                
                # S3 커넥터의 임시 파일도 정리
                self.s3_connector.cleanup_temp_files()
            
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
                    **comment,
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

    def process_content_insights(self, content_data, summary_text=None, keywords_json=None):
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
            'summary_text': summary_text,
            'keywords_json': keywords_json,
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
    
    def cleanup(self):
        """리소스 정리 - 간소화된 버전 (DB 연결 유지)"""
        try:
            print("🧹 Starting pipeline cleanup...")
            
            # 1. S3 커넥터 정리
            if hasattr(self, 's3_connector'):
                self.s3_connector.cleanup_temp_files()
            
            # 2. 감정분석 모델 메모리 해제
            if hasattr(self, 'sentiment_model') and self.sentiment_model:
                try:
                    if hasattr(self.sentiment_model, 'model'):
                        del self.sentiment_model.model
                    if hasattr(self.sentiment_model, 'tokenizer'):
                        del self.sentiment_model.tokenizer
                    del self.sentiment_model
                    self.sentiment_model = None
                    print("🧹 Sentiment model memory freed")
                except Exception as e:
                    print(f"Warning: Sentiment model cleanup error: {e}")
            
            # 3. MySQL 커넥션 풀 부드러운 정리 (연결 유지)
            if hasattr(self, 'mysql_connector') and self.mysql_connector:
                try:
                    self.mysql_connector.soft_cleanup()
                    print("🔧 MySQL connection pool cleaned up")
                except Exception as e:
                    print(f"Warning: MySQL cleanup error: {e}")
            
            # 4. 임시 파일 정리
            self._cleanup_temp_files()
            
            # 5. 가비지 컬렉션
            import gc
            gc.collect()
            
            print("✅ Pipeline cleanup completed (DB connection preserved)")
            
        except Exception as e:
            print(f"Warning: Pipeline cleanup error: {e}")

    def _cleanup_temp_files(self):
        """임시 파일 정리 - 간소화된 버전"""
        try:
            import glob
            import time
            
            temp_patterns = ["temp_*", "*.tmp"]
            cleaned_count = 0
            
            for pattern in temp_patterns:
                try:
                    temp_files = glob.glob(pattern)
                    for temp_file in temp_files:
                        for attempt in range(3):
                            try:
                                if os.path.exists(temp_file):
                                    os.remove(temp_file)
                                cleaned_count += 1
                                break
                            except (PermissionError, OSError):
                                if attempt < 2:
                                    time.sleep(0.3)
                                    import gc
                                    gc.collect()
                                    continue
                                break
                            except:
                                break
                except:
                    continue
            
            if cleaned_count > 0:
                print(f"🧹 Pipeline: cleaned {cleaned_count} temp files")
                
        except Exception as e:
            print(f"Warning: Pipeline temp files cleanup error: {e}")


    def _force_cleanup_all_temp_files(self):
        """프로세스 전체 임시 파일 강제 정리"""
        try:
            import glob
            import time
            import shutil
            
            # 다양한 임시 파일 패턴들
            temp_patterns = [
                "temp_*",
                "*.tmp",
                "/tmp/*temp*",
                "chroma_*"
            ]
            
            cleaned_count = 0
            failed_count = 0
            
            for pattern in temp_patterns:
                try:
                    temp_files = glob.glob(pattern)
                    for temp_file in temp_files:
                        for attempt in range(3):
                            try:
                                if os.path.isdir(temp_file):
                                    shutil.rmtree(temp_file, ignore_errors=True)
                                else:
                                    if os.path.exists(temp_file):
                                        os.remove(temp_file)
                                cleaned_count += 1
                                break
                            except (PermissionError, OSError):
                                if attempt < 2:
                                    time.sleep(0.3)
                                    # 가비지 컬렉션으로 파일 핸들 해제 시도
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
                print(f"🧹 Force cleaned {cleaned_count} temp files/dirs")
            if failed_count > 0:
                print(f"⚠️ Failed to clean {failed_count} files (may be in use)")
                
        except Exception as e:
            print(f"Warning: Force temp files cleanup error: {e}")