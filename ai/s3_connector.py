import os
import boto3
from botocore.exceptions import NoCredentialsError, ClientError
from botocore.config import Config  # Config import 추가
from dotenv import load_dotenv
import threading
import time
# .env 파일 로드
load_dotenv()

class S3Connector:
    def __init__(self, aws_access_key=None, aws_secret_key=None, region='ap-northeast-2'):
        """
        S3 연동을 위한 클래스 - 연결 풀 관리 강화

        Args:
            aws_access_key: AWS Access Key (환경변수에서 자동 로드 가능)
            aws_secret_key: AWS Secret Key (환경변수에서 자동 로드 가능)
            region: AWS 리전
        """
        self.aws_access_key = aws_access_key or os.getenv('AWS_ACCESS_KEY_ID')
        self.aws_secret_key = aws_secret_key or os.getenv('AWS_SECRET_ACCESS_KEY')
        self.region = region
        self.s3_client = None
        self._temp_files = []  # 임시 파일들 추적
        self._connection_lock = threading.Lock()  # 연결 관리용 락
        
        # S3 연결 설정 최적화
        self.config = Config(
            region_name=region,
            retries={
                'max_attempts': 3,
                'mode': 'adaptive'
            },
            max_pool_connections=10,  # 연결 풀 크기 제한
            connect_timeout=60,
            read_timeout=60
        )

        # S3 클라이언트 초기화
        if self.aws_access_key and self.aws_secret_key:
            self._init_s3_client()

    def _init_s3_client(self):
        """S3 클라이언트 초기화 - 연결 풀 관리"""
        try:
            with self._connection_lock:
                # 기존 클라이언트가 있다면 정리
                if self.s3_client:
                    self._close_s3_client()
                
                self.s3_client = boto3.client(
                    's3',
                    aws_access_key_id=self.aws_access_key,
                    aws_secret_access_key=self.aws_secret_key,
                    config=self.config
                )
                print(f"✅ S3 client initialized with connection pool")
                
        except Exception as e:
            print(f"S3 클라이언트 초기화 실패: {e}")
            self.s3_client = None

    def _close_s3_client(self):
        """S3 클라이언트 연결 정리 - 강화된 버전"""
        try:
            if self.s3_client:
                # boto3 클라이언트의 연결 풀 강제 정리
                try:
                    # 내부 HTTP 세션 정리
                    if hasattr(self.s3_client, '_endpoint'):
                        endpoint = self.s3_client._endpoint
                        if hasattr(endpoint, 'http_session'):
                            try:
                                endpoint.http_session.close()
                            except Exception as e:
                                print(f"Warning: HTTP session close error: {e}")
                        
                        # 연결 풀 정리
                        if hasattr(endpoint, '_adapter'):
                            try:
                                adapter = endpoint._adapter
                                if hasattr(adapter, 'close'):
                                    adapter.close()
                            except Exception as e:
                                print(f"Warning: Adapter close error: {e}")
                        
                        # 추가 연결 정리
                        if hasattr(endpoint, '_endpoint_prefix'):
                            try:
                                # boto3 내부 연결 정리
                                if hasattr(self.s3_client, '_client_config'):
                                    config = self.s3_client._client_config
                                    if hasattr(config, 'loader'):
                                        try:
                                            # 내부 로더 정리
                                            pass
                                        except:
                                            pass
                            except Exception as e:
                                print(f"Warning: Additional cleanup error: {e}")
                                
                except Exception as e:
                    print(f"Warning: S3 client internal cleanup error: {e}")
                
                # 클라이언트 객체 삭제
                del self.s3_client
                self.s3_client = None
                
            print("🔧 S3 client connections closed")
            
        except Exception as e:
            print(f"Warning: S3 client cleanup error: {e}")

    def _ensure_client(self):
        """클라이언트 상태 확인 및 재생성"""
        if not self.s3_client:
            self._init_s3_client()
        return self.s3_client is not None
    
    def list_objects(self, bucket_name, prefix="", max_keys=1000):
        """
        S3 버킷의 객체 목록 조회 - 연결 관리 강화

        Args:
            bucket_name: 버킷 이름
            prefix: 접두사 필터
            max_keys: 최대 반환 객체 수

        Returns:
            list: 객체 키 목록
        """
        if not self._ensure_client():
            print("S3 클라이언트가 초기화되지 않았습니다.")
            return []

        try:
            with self._connection_lock:
                response = self.s3_client.list_objects_v2(
                    Bucket=bucket_name, 
                    Prefix=prefix,
                    MaxKeys=max_keys
                )

            if 'Contents' in response:
                objects = [obj['Key'] for obj in response['Contents']]
                print(f"✅ Found {len(objects)} objects with prefix '{prefix}'")
                return objects
            else:
                print(f"📋 No objects found with prefix '{prefix}'")
                return []

        except Exception as e:
            print(f"S3 객체 목록 조회 실패: {e}")
            # 연결 문제가 있을 수 있으므로 클라이언트 재생성 시도
            try:
                self._init_s3_client()
                if self.s3_client:
                    return self.list_objects(bucket_name, prefix, max_keys)
            except:
                pass
            return []

    def upload_file(self, local_file_path, bucket_name, s3_key):
        """
        로컬 파일을 S3에 업로드 - 연결 관리 강화

        Args:
            local_file_path: 로컬 파일 경로
            bucket_name: 대상 S3 버킷
            s3_key: S3 객체 키

        Returns:
            bool: 업로드 성공 여부
        """
        if not self._ensure_client():
            print("S3 클라이언트가 초기화되지 않았습니다.")
            return False

        try:
            with self._connection_lock:
                self.s3_client.upload_file(local_file_path, bucket_name, s3_key)
            
            print(f"✅ Uploaded to s3://{bucket_name}/{s3_key}")
            return True
            
        except Exception as e:
            print(f"S3 파일 업로드 실패: {e}")
            # 연결 문제가 있을 수 있으므로 클라이언트 재생성 시도
            try:
                self._init_s3_client()
                if self.s3_client:
                    return self.upload_file(local_file_path, bucket_name, s3_key)
            except:
                pass
            return False

    def download_file(self, bucket_name, s3_key, local_file_path):
        """
        S3에서 로컬로 파일 다운로드 - 연결 관리 강화

        Args:
            bucket_name: S3 버킷 이름
            s3_key: S3 객체 키
            local_file_path: 로컬 저장 경로

        Returns:
            bool: 다운로드 성공 여부
        """
        if not self._ensure_client():
            print("S3 클라이언트가 초기화되지 않았습니다.")
            return False

        try:
            with self._connection_lock:
                self.s3_client.download_file(bucket_name, s3_key, local_file_path)
            
            # 임시 파일 추적에 추가 (temp_로 시작하는 파일만)
            if os.path.basename(local_file_path).startswith('temp_'):
                self._temp_files.append(local_file_path)
            
            return True
            
        except Exception as e:
            print(f"S3 파일 다운로드 실패: {e}")
            # 연결 문제가 있을 수 있으므로 클라이언트 재생성 시도
            try:
                self._init_s3_client()
                if self.s3_client:
                    return self.download_file(bucket_name, s3_key, local_file_path)
            except:
                pass
            return False

    def delete_object(self, bucket_name, s3_key):
        """
        S3 객체 삭제

        Args:
            bucket_name: S3 버킷 이름
            s3_key: 삭제할 객체 키

        Returns:
            bool: 삭제 성공 여부
        """
        if not self.s3_client:
            print("S3 클라이언트가 초기화되지 않았습니다.")
            return False

        try:
            self.s3_client.delete_object(Bucket=bucket_name, Key=s3_key)
            print(f"'s3://{bucket_name}/{s3_key}' 객체를 삭제했습니다.")
            return True
        except Exception as e:
            print(f"S3 객체 삭제 실패: {e}")
            return False
        
    def get_object_info(self, bucket_name, s3_key):
        """
        S3 객체 정보 조회

        Args:
            bucket_name: S3 버킷 이름
            s3_key: 객체 키

        Returns:
            dict: 객체 메타데이터
        """
        if not self.s3_client:
            print("S3 클라이언트가 초기화되지 않았습니다.")
            return None

        try:
            response = self.s3_client.head_object(Bucket=bucket_name, Key=s3_key)
            info = {
                'size': response.get('ContentLength', 0),
                'last_modified': response.get('LastModified'),
                'content_type': response.get('ContentType'),
                'etag': response.get('ETag')
            }
            print(f"객체 정보 - 크기: {info['size']} bytes, 수정일: {info['last_modified']}")
            return info
        except Exception as e:
            print(f"S3 객체 정보 조회 실패: {e}")
            return None

    def get_s3_path(self, bucket_name, key):
        """
        S3 경로 문자열 생성 (Spark에서 사용할 수 있는 형식)

        Args:
            bucket_name: 버킷 이름
            key: 객체 키

        Returns:
            str: s3a://bucket/key 형식의 경로
        """
        return f"s3a://{bucket_name}/{key}"

    def get_credentials(self):
        """
        AWS 자격증명 반환 (다른 서비스에서 사용)

        Returns:
            tuple: (access_key, secret_key, region)
        """
        return self.aws_access_key, self.aws_secret_key, self.region
    
    def cleanup_temp_files(self):
        """임시 파일들 정리 - 간소화된 버전"""
        cleaned_count = 0
        failed_files = []
        
        for temp_file in self._temp_files[:]:
            try:
                if os.path.exists(temp_file):
                    for attempt in range(3):
                        try:
                            os.remove(temp_file)
                            cleaned_count += 1
                            break
                        except PermissionError:
                            if attempt < 2:
                                import time
                                time.sleep(0.3)
                                import gc
                                gc.collect()
                                continue
                            else:
                                failed_files.append(temp_file)
                                break
                
                self._temp_files.remove(temp_file)
                
            except Exception as e:
                try:
                    self._temp_files.remove(temp_file)
                except:
                    pass
        
        if cleaned_count > 0:
            print(f"🧹 S3: Cleaned {cleaned_count} temporary files")
        
        if failed_files:
            self._temp_files = failed_files
            print(f"⚠️ S3: {len(failed_files)} files remain locked")


    def cleanup_connections(self):
        """연결 정리 - 파일 핸들 누수 방지"""
        try:
            with self._connection_lock:
                self._close_s3_client()
            print("🔧 S3 connections cleaned up")
        except Exception as e:
            print(f"Warning: S3 connection cleanup error: {e}")

    def get_connection_info(self):
        """연결 상태 정보"""
        return {
            "client_active": self.s3_client is not None,
            "temp_files_count": len(self._temp_files),
            "region": self.region
        }

    def force_cleanup_all_resources(self):
        """모든 S3 리소스 강제 정리"""
        try:
            print("🔧 Force cleaning all S3 resources...")
            
            # 1. 임시 파일 정리
            self.cleanup_temp_files()
            
            # 2. 연결 정리
            self._close_s3_client()
            
            # 3. 가비지 컬렉션
            import gc
            gc.collect()
            
            print("✅ S3 resources cleanup completed")
            
        except Exception as e:
            print(f"Warning: S3 cleanup error: {e}")


    def __del__(self):
        """소멸자에서 리소스 정리 - 강화된 버전"""
        try:
            self.force_cleanup_all_resources()
        except:
            pass