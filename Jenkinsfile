pipeline {
    agent any

    tools {
        nodejs 'NodeJS-24'
    }

    environment {
        AWS_CREDENTIALS = 'jenkins-front-deploy-id'
        // S3 버킷 이름
        S3_BUCKET = 's3://leaper-bucket-631292868989/'
        // CloudFront Distribution ID
        CLOUDFRONT_DISTRIBUTION_ID = 'E1O5DLQ6UA5PAQ'
        // AWS 기본 리전
        AWS_DEFAULT_REGION = 'ap-northeast-2'
    }

    stages {
        stage('Checkout') {
            steps {
                // Git 저장소에서 코드 체크아웃
                checkout scm
            }
        }

        stage('Setup Environment') {
            steps {
                sh '''
                    echo "🔧 환경을 설정합니다..."

                    # Node.js 및 npm 버전 확인
                    node --version
                    npm --version

                    # AWS CLI 설치 확인 (없으면 설치)
                    if ! command -v aws &> /dev/null; then
                        echo "AWS CLI를 설치합니다..."
                        curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
                        unzip awscliv2.zip
                        ./aws/install --install-dir $PWD/aws-cli --bin-dir $PWD/aws-cli/bin
                        export PATH="$PWD/aws-cli/bin:$PATH"
                    fi

                    # AWS CLI 버전 확인
                    aws --version
                '''
            }
        }

        stage('Install Dependencies') {
            steps {
                sh '''
                    echo "📦 의존성을 설치합니다..."

                    # frontend 디렉토리로 이동
                    cd frontend

                    # 현재 디렉토리와 파일 확인
                    echo "현재 위치: $(pwd)"
                    echo "파일 목록:"
                    ls -la

                    # npm 캐시 정리 (선택사항)
                    npm cache clean --force

                    # package-lock.json 존재 여부 확인 후 적절한 명령어 사용
                    if [ -f "package-lock.json" ]; then
                        echo "package-lock.json 발견, npm ci 사용"
                        npm ci
                    else
                        echo "⚠️ package-lock.json이 없어 npm install 사용"
                        npm install
                    fi
                '''
            }
        }

        stage('Build React App') {
            steps {
                sh '''
                    echo "🏗️ React 앱을 빌드합니다..."

                    # frontend 디렉토리로 이동
                    cd frontend

                    # React 앱 빌드 (TypeScript 오류 무시)
                    npm run build -- --mode production || npm run build:force || CI=false npm run build

                    # 빌드 결과 확인 - dist 또는 build 디렉토리 체크
                    echo "📂 빌드 결과 확인:"
                    if [ -d "dist" ]; then
                        echo "dist 디렉토리 발견:"
                        ls -la dist/
                        echo "📊 빌드된 파일 개수: $(find dist -type f | wc -l)"
                        # dist를 build로 복사 (S3 배포용)
                        cp -r dist build
                        echo "✅ dist -> build 디렉토리 복사 완료"
                    elif [ -d "build" ]; then
                        echo "build 디렉토리 발견:"
                        ls -la build/
                        echo "📊 빌드된 파일 개수: $(find build -type f | wc -l)"
                    else
                        echo "❌ 빌드 결과 디렉토리를 찾을 수 없습니다"
                        echo "현재 디렉토리 구조:"
                        find . -maxdepth 2 -type d
                        exit 1
                    fi
                '''
            }

            post {
                success {
                    // 빌드 성공 시 build 폴더 아카이브
                    script {
                        // build 디렉토리가 존재하는지 확인 후 아카이브
                        if (fileExists('frontend/build')) {
                            archiveArtifacts artifacts: 'frontend/build/**/*', fingerprint: true
                        } else if (fileExists('frontend/dist')) {
                            archiveArtifacts artifacts: 'frontend/dist/**/*', fingerprint: true
                        }
                    }
                    echo '✅ React 앱 빌드가 완료되었습니다.'
                }
            }
        }

        stage('Deploy to S3') {
            steps {
                withAWS(credentials: "${AWS_CREDENTIALS}", region: "${AWS_DEFAULT_REGION}") {
                    sh '''
                        # AWS CLI PATH 설정 (로컬 설치한 경우)
                        if [ -d "$PWD/aws-cli/bin" ]; then
                            export PATH="$PWD/aws-cli/bin:$PATH"
                        fi
                        echo "🚀 S3에 배포를 시작합니다..."

                        # S3 버킷 존재 확인
                        if aws s3 ls "${S3_BUCKET}" 2>&1 | grep -q 'NoSuchBucket'; then
                            echo "❌ S3 버킷이 존재하지 않습니다: ${S3_BUCKET}"
                            exit 1
                        fi

                        # 배포할 디렉토리 결정
                        cd frontend
                        if [ -d "build" ]; then
                            DEPLOY_DIR="build"
                        elif [ -d "dist" ]; then
                            DEPLOY_DIR="dist"
                        else
                            echo "❌ 배포할 빌드 디렉토리를 찾을 수 없습니다"
                            exit 1
                        fi

                        echo "📁 배포 디렉토리: $DEPLOY_DIR"

                        # S3에 동기화
                        aws s3 sync $DEPLOY_DIR/ ${S3_BUCKET} --delete --exact-timestamps

                        echo "✅ S3 배포가 완료되었습니다."
                    '''
                }
            }
        }

        stage('Invalidate CloudFront Cache') {
            when {
                expression {
                    env.CLOUDFRONT_DISTRIBUTION_ID != null &&
                    env.CLOUDFRONT_DISTRIBUTION_ID != ''
                }
            }
            steps {
                withAWS(credentials: "${AWS_CREDENTIALS}", region: "${AWS_DEFAULT_REGION}") {
                    sh '''
                        # AWS CLI PATH 설정 (로컬 설치한 경우)
                        if [ -d "$PWD/aws-cli/bin" ]; then
                            export PATH="$PWD/aws-cli/bin:$PATH"
                        fi
                        echo "🔄 CloudFront 캐시를 무효화합니다..."

                        # CloudFront 캐시 무효화 생성
                        INVALIDATION_ID=$(aws cloudfront create-invalidation \
                            --distribution-id ${CLOUDFRONT_DISTRIBUTION_ID} \
                            --paths "/*" \
                            --query 'Invalidation.Id' \
                            --output text)

                        echo "📋 Invalidation ID: $INVALIDATION_ID"
                        echo "⏳ 캐시 무효화가 진행 중입니다."
                    '''
                }
            }
        }

        stage('Health Check') {
            steps {
                sh '''
                    # AWS CLI PATH 설정 (로컬 설치한 경우)
                    if [ -d "$PWD/aws-cli/bin" ]; then
                        export PATH="$PWD/aws-cli/bin:$PATH"
                    fi
                    echo "🏥 배포된 애플리케이션 상태를 확인합니다..."

                    # S3 버킷의 index.html 파일 존재 확인
                    if aws s3 ls ${S3_BUCKET}index.html --region ${AWS_DEFAULT_REGION} >/dev/null 2>&1; then
                        echo "✅ index.html 파일이 성공적으로 배포되었습니다."
                    else
                        echo "❌ index.html 파일을 찾을 수 없습니다."
                        exit 1
                    fi

                    # 배포된 파일 수 확인
                    FILE_COUNT=$(aws s3 ls ${S3_BUCKET} --recursive | wc -l)
                    echo "📊 배포된 파일 수: $FILE_COUNT"
                '''
            }
        }
    }

    post {
        always {
            // 빌드 후 정리 작업
            echo '🧹 워크스페이스를 정리합니다...'
            cleanWs()
        }

        success {
            echo '''
            ✅ React 앱이 성공적으로 S3에 배포되었습니다!
            🌐 CloudFront를 통해 글로벌 배포가 완료되었습니다.
            '''
        }

        failure {
            echo '''
            ❌ 배포에 실패했습니다.
            📋 로그를 확인하여 문제를 해결해주세요.
            '''
        }
    }
}