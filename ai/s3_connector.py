import os
import boto3
from botocore.exceptions import NoCredentialsError, ClientError
from dotenv import load_dotenv

# .env 파일 로드
load_dotenv()

class S3Connector:
    def __init__(self, aws_access_key=None, aws_secret_key=None, region='ap-northeast-2'):
        """
        S3 연동을 위한 클래스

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

        # S3 클라이언트 초기화
        if self.aws_access_key and self.aws_secret_key:
            self._init_s3_client()

    def _init_s3_client(self):
        """S3 클라이언트 초기화"""
        try:
            self.s3_client = boto3.client(
                's3',
                aws_access_key_id=self.aws_access_key,
                aws_secret_access_key=self.aws_secret_key,
                region_name=self.region
            )
        except Exception as e:
            print(f"S3 클라이언트 초기화 실패: {e}")
            self.s3_client = None


    def test_connection(self, bucket_name):
        """
        S3 연결 테스트

        Args:
            bucket_name: 테스트할 S3 버킷 이름

        Returns:
            bool: 연결 성공 여부
        """
        if not self.s3_client:
            print("S3 클라이언트가 초기화되지 않았습니다.")
            return False

        try:
            # 버킷 존재 확인
            self.s3_client.head_bucket(Bucket=bucket_name)
            print(f"S3 버킷 '{bucket_name}' 연결 성공!")
            return True

        except NoCredentialsError:
            print("AWS 자격 증명이 없습니다. AWS_ACCESS_KEY_ID와 AWS_SECRET_ACCESS_KEY를 확인하세요.")
            return False
        except ClientError as e:
            error_code = e.response['Error']['Code']
            if error_code == '404':
                print(f"버킷 '{bucket_name}'을 찾을 수 없습니다.")
            elif error_code == '403':
                print(f"버킷 '{bucket_name}'에 대한 접근 권한이 없습니다.")
            else:
                print(f"S3 연결 오류: {e}")
            return False

    def list_objects(self, bucket_name, prefix="", max_keys=1000):
        """
        S3 버킷의 객체 목록 조회

        Args:
            bucket_name: 버킷 이름
            prefix: 접두사 필터
            max_keys: 최대 반환 객체 수

        Returns:
            list: 객체 키 목록
        """
        if not self.s3_client:
            print("S3 클라이언트가 초기화되지 않았습니다.")
            return []

        try:
            response = self.s3_client.list_objects_v2(
                Bucket=bucket_name, 
                Prefix=prefix,
                MaxKeys=max_keys
            )

            if 'Contents' in response:
                objects = [obj['Key'] for obj in response['Contents']]
                print(f"버킷 '{bucket_name}'의 객체 목록 ({len(objects)}개):")
                for obj in objects:
                    print(f"  - {obj}")
                return objects
            else:
                print(f"버킷 '{bucket_name}'에서 '{prefix}' 접두사를 가진 객체를 찾을 수 없습니다.")
                return []

        except Exception as e:
            print(f"S3 객체 목록 조회 실패: {e}")
            return []

    def upload_file(self, local_file_path, bucket_name, s3_key):
        """
        로컬 파일을 S3에 업로드

        Args:
            local_file_path: 로컬 파일 경로
            bucket_name: 대상 S3 버킷
            s3_key: S3 객체 키

        Returns:
            bool: 업로드 성공 여부
        """
        if not self.s3_client:
            print("S3 클라이언트가 초기화되지 않았습니다.")
            return False

        try:
            self.s3_client.upload_file(local_file_path, bucket_name, s3_key)
            print(f"파일 '{local_file_path}'를 's3://{bucket_name}/{s3_key}'에 업로드했습니다.")
            return True
        except Exception as e:
            print(f"S3 파일 업로드 실패: {e}")
            return False

    def download_file(self, bucket_name, s3_key, local_file_path):
        """
        S3에서 로컬로 파일 다운로드

        Args:
            bucket_name: S3 버킷 이름
            s3_key: S3 객체 키
            local_file_path: 로컬 저장 경로

        Returns:
            bool: 다운로드 성공 여부
        """
        if not self.s3_client:
            print("S3 클라이언트가 초기화되지 않았습니다.")
            return False

        try:
            self.s3_client.download_file(bucket_name, s3_key, local_file_path)
            # 임시 파일 추적에 추가
            if local_file_path.startswith('temp_'):
                self._temp_files.append(local_file_path)
            return True
        except Exception as e:
            print(f"S3 파일 다운로드 실패: {e}")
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
        """임시 파일들 정리"""
        cleaned_count = 0
        for temp_file in self._temp_files[:]:  # 복사본으로 순회
            try:
                if os.path.exists(temp_file):
                    os.remove(temp_file)
                    cleaned_count += 1
                self._temp_files.remove(temp_file)
            except Exception as e:
                print(f"Warning: Failed to clean temp file {temp_file}: {e}")
        
        if cleaned_count > 0:
            print(f"🧹 Cleaned up {cleaned_count} temporary files")

    def __del__(self):
        """소멸자에서 임시 파일 정리"""
        try:
            self.cleanup_temp_files()
        except:
            pass