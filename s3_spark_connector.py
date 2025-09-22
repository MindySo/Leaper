import os
from pyspark.sql import SparkSession
from pyspark.conf import SparkConf
import boto3
from botocore.exceptions import NoCredentialsError, ClientError
from dotenv import load_dotenv

# .env 파일 로드
load_dotenv()

class S3SparkConnector:
    def __init__(self, aws_access_key=None, aws_secret_key=None, region='us-east-1'):
        """
        S3와 Spark를 연동하는 클래스

        Args:
            aws_access_key: AWS Access Key (환경변수에서 자동 로드 가능)
            aws_secret_key: AWS Secret Key (환경변수에서 자동 로드 가능)
            region: AWS 리전
        """
        self.aws_access_key = aws_access_key or os.getenv('AWS_ACCESS_KEY_ID')
        self.aws_secret_key = aws_secret_key or os.getenv('AWS_SECRET_ACCESS_KEY')
        self.region = region
        self.spark = None

    def create_spark_session(self, app_name="S3SparkApp"):
        """
        S3 연동이 가능한 Spark 세션 생성
        """
        conf = SparkConf()
        conf.setAppName(app_name)

        # JAR 파일이 Spark jars 디렉토리에 있는지 확인
        import pyspark
        spark_jars_dir = os.path.join(os.path.dirname(pyspark.__file__), "jars")
        hadoop_aws_jar = os.path.join(spark_jars_dir, "hadoop-aws-3.3.4.jar")
        aws_sdk_jar = os.path.join(spark_jars_dir, "aws-java-sdk-bundle-1.12.565.jar")

        if os.path.exists(hadoop_aws_jar) and os.path.exists(aws_sdk_jar):
            print("OK: Hadoop AWS JAR files found in Spark jars directory")
        else:
            # 로컬 jars 디렉토리에서 확인
            local_jar_path = os.path.join(os.getcwd(), "jars")
            local_hadoop_aws = os.path.join(local_jar_path, "hadoop-aws-3.3.4.jar")
            local_aws_sdk = os.path.join(local_jar_path, "aws-java-sdk-bundle-1.12.565.jar")

            if os.path.exists(local_hadoop_aws) and os.path.exists(local_aws_sdk):
                conf.set("spark.jars", f"{local_hadoop_aws},{local_aws_sdk}")
                print("OK: Using JAR files from local jars directory")
            else:
                print("WARNING: Hadoop AWS JAR files not found. S3 integration may be limited.")

        # Hadoop AWS 라이브러리 설정 (S3 연결을 위해 필요)
        conf.set("spark.hadoop.fs.s3a.impl", "org.apache.hadoop.fs.s3a.S3AFileSystem")
        conf.set("spark.hadoop.fs.s3a.aws.credentials.provider",
                "org.apache.hadoop.fs.s3a.SimpleAWSCredentialsProvider")

        if self.aws_access_key and self.aws_secret_key:
            conf.set("spark.hadoop.fs.s3a.access.key", self.aws_access_key)
            conf.set("spark.hadoop.fs.s3a.secret.key", self.aws_secret_key)

        # S3 관련 추가 설정
        conf.set("spark.hadoop.fs.s3a.endpoint", f"s3.{self.region}.amazonaws.com")
        conf.set("spark.hadoop.fs.s3a.path.style.access", "false")
        conf.set("spark.hadoop.fs.s3a.connection.ssl.enabled", "true")

        # 추가 S3 최적화 설정
        conf.set("spark.hadoop.fs.s3a.block.size", "134217728")  # 128MB
        conf.set("spark.hadoop.fs.s3a.buffer.dir", "/tmp")
        conf.set("spark.hadoop.fs.s3a.fast.upload", "true")

        # Windows 환경에서 Hadoop 문제 해결
        import platform
        if platform.system() == "Windows":
            # HADOOP_HOME 설정을 우회하는 방법
            conf.set("spark.sql.adaptive.enabled", "false")
            conf.set("spark.serializer", "org.apache.spark.serializer.KryoSerializer")
            # JAR 파일 로딩 방식 변경
            conf.set("spark.sql.execution.arrow.pyspark.enabled", "false")

        try:
            self.spark = SparkSession.builder.config(conf=conf).getOrCreate()
            print(f"Spark 세션이 생성되었습니다: {app_name}")
            return self.spark
        except Exception as e:
            print(f"Spark 세션 생성 실패: {e}")
            return None

    def test_s3_connection(self, bucket_name):
        """
        S3 연결 테스트
        """
        try:
            s3_client = boto3.client(
                's3',
                aws_access_key_id=self.aws_access_key,
                aws_secret_access_key=self.aws_secret_key,
                region_name=self.region
            )

            # 버킷 존재 확인
            s3_client.head_bucket(Bucket=bucket_name)
            print(f"S3 버킷 '{bucket_name}' 연결 성공!")
            return True

        except NoCredentialsError:
            print("AWS 자격 증명이 없습니다. AWS_ACCESS_KEY_ID와 AWS_SECRET_ACCESS_KEY를 확인하세요.")
            return False
        except ClientError as e:
            error_code = e.response['Error']['Code']
            if error_code == '404':
                print(f"버킷 '{bucket_name}'을 찾을 수 없습니다.")
            else:
                print(f"S3 연결 오류: {e}")
            return False

    def read_from_s3(self, s3_path, file_format="parquet"):
        """
        S3에서 데이터 읽기

        Args:
            s3_path: S3 경로 (예: s3a://bucket-name/path/to/file)
            file_format: 파일 형식 (parquet, csv, json 등)
        """
        if not self.spark:
            print("Spark 세션이 없습니다. create_spark_session()을 먼저 호출하세요.")
            return None

        try:
            if file_format.lower() == "parquet":
                df = self.spark.read.parquet(s3_path)
            elif file_format.lower() == "csv":
                df = self.spark.read.option("header", "true").csv(s3_path)
            elif file_format.lower() == "json":
                df = self.spark.read.json(s3_path)
            else:
                print(f"지원하지 않는 파일 형식: {file_format}")
                return None

            print(f"S3에서 데이터를 성공적으로 읽었습니다: {s3_path}")
            return df

        except Exception as e:
            print(f"S3 데이터 읽기 실패: {e}")
            return None

    def write_to_s3(self, dataframe, s3_path, file_format="parquet", mode="overwrite"):
        """
        S3에 데이터 쓰기

        Args:
            dataframe: Spark DataFrame
            s3_path: S3 경로
            file_format: 파일 형식
            mode: 쓰기 모드 (overwrite, append 등)
        """
        if not self.spark:
            print("Spark 세션이 없습니다.")
            return False

        try:
            if file_format.lower() == "parquet":
                dataframe.write.mode(mode).parquet(s3_path)
            elif file_format.lower() == "csv":
                dataframe.write.mode(mode).option("header", "true").csv(s3_path)
            elif file_format.lower() == "json":
                dataframe.write.mode(mode).json(s3_path)
            else:
                print(f"지원하지 않는 파일 형식: {file_format}")
                return False

            print(f"S3에 데이터를 성공적으로 저장했습니다: {s3_path}")
            return True

        except Exception as e:
            print(f"S3 데이터 쓰기 실패: {e}")
            return False

    def list_s3_files(self, bucket_name, prefix=""):
        """
        S3 버킷의 파일 목록 조회
        """
        try:
            s3_client = boto3.client(
                's3',
                aws_access_key_id=self.aws_access_key,
                aws_secret_access_key=self.aws_secret_key,
                region_name=self.region
            )

            response = s3_client.list_objects_v2(Bucket=bucket_name, Prefix=prefix)

            if 'Contents' in response:
                files = [obj['Key'] for obj in response['Contents']]
                print(f"버킷 '{bucket_name}'의 파일 목록:")
                for file in files:
                    print(f"  - {file}")
                return files
            else:
                print(f"버킷 '{bucket_name}'에 파일이 없습니다.")
                return []

        except Exception as e:
            print(f"S3 파일 목록 조회 실패: {e}")
            return []

    def stop_spark(self):
        """
        Spark 세션 종료
        """
        if self.spark:
            self.spark.stop()
            print("Spark 세션이 종료되었습니다.")


# 사용 예제
def example_usage():
    """
    S3-Spark 연동 사용 예제
    """
    # 1. 커넥터 생성 (AWS 자격증명은 환경변수에서 자동 로드)
    connector = S3SparkConnector(region='ap-northeast-2')  # 서울 리전

    # 2. S3 연결 테스트
    bucket_name = "your-bucket-name"  # 실제 버킷명으로 변경
    if not connector.test_s3_connection(bucket_name):
        print("S3 연결에 실패했습니다. 자격증명과 버킷명을 확인하세요.")
        return

    # 3. Spark 세션 생성
    spark = connector.create_spark_session("S3DataProcessing")
    if not spark:
        return

    # 4. S3 파일 목록 조회
    files = connector.list_s3_files(bucket_name, prefix="data/")

    # 5. S3에서 데이터 읽기
    s3_path = f"s3a://{bucket_name}/data/sample.parquet"
    df = connector.read_from_s3(s3_path, file_format="parquet")

    if df:
        # 데이터 확인
        print("데이터 스키마:")
        df.printSchema()

        print("데이터 샘플 (상위 10개 행):")
        df.show(10)

        # 간단한 데이터 처리
        processed_df = df.select("*").limit(100)

        # 처리된 데이터를 S3에 다시 저장
        output_path = f"s3a://{bucket_name}/processed/output.parquet"
        connector.write_to_s3(processed_df, output_path)

    # 6. Spark 세션 종료
    connector.stop_spark()


if __name__ == "__main__":
    print("S3-Spark 연동 스크립트")
    print("사용하기 전에 다음을 확인하세요:")
    print("1. AWS 자격증명 설정 (환경변수 또는 직접 입력)")
    print("2. 실제 S3 버킷명으로 변경")
    print("3. Hadoop AWS JAR 파일 필요 (별도 다운로드)")
    print()

    # 환경변수 확인
    if os.getenv('AWS_ACCESS_KEY_ID') and os.getenv('AWS_SECRET_ACCESS_KEY'):
        print("✓ AWS 자격증명이 환경변수에 설정되어 있습니다.")
    else:
        print("⚠ AWS 자격증명을 환경변수에 설정하거나 직접 입력해야 합니다:")
        print("  export AWS_ACCESS_KEY_ID=your_access_key")
        print("  export AWS_SECRET_ACCESS_KEY=your_secret_key")

    # example_usage()  # 실제 사용시 주석 해제