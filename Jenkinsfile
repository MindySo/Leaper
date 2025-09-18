pipeline {
    agent any

    tools {
        nodejs 'NodeJS-24'  // Jenkins 도구 설정에서 추가한 NodeJS 이름
    }

    environment {
        // AWS 자격 증명 ID (Jenkins Credentials에서 설정)
        AWS_CREDENTIALS = 'jenkins-front-deploy-id'

        // S3 버킷 이름
        S3_BUCKET = 's3://leaper-bucket-631292868989/'

        // CloudFront Distribution ID
        CLOUDFRONT_DISTRIBUTION_ID = 'E1O5DLQ6UA5PAQ'

        // AWS 기본 리전
        AWS_DEFAULT_REGION = 'us-east-1'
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
                        sudo ./aws/install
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

                    # npm 캐시 정리 (선택사항)
                    npm cache clean --force

                    # 의존성 설치 (clean install)
                    npm ci
                '''
            }
        }

        stage('Build React App') {
            steps {
                sh '''
                    echo "🏗️ React 앱을 빌드합니다..."

                    # React 앱 빌드
                    npm run build

                    # 빌드 결과 확인
                    echo "📂 빌드 결과:"
                    ls -la build/

                    # 빌드된 파일 개수 확인
                    echo "📊 빌드된 파일 개수: $(find build -type f | wc -l)"
                '''
            }

            post {
                success {
                    // 빌드 성공 시 build 폴더 아카이브
                    archiveArtifacts artifacts: 'build/**/*', fingerprint: true
                    echo '✅ React 앱 빌드가 완료되었습니다.'
                }
            }
        }

        stage('Deploy to S3') {
            steps {
                withAWS(credentials: "${AWS_CREDENTIALS}", region: "${AWS_DEFAULT_REGION}") {
                    sh '''
                        echo "🚀 S3에 배포를 시작합니다..."

                        # S3 버킷 존재 확인
                        if aws s3 ls "${S3_BUCKET}" 2>&1 | grep -q 'NoSuchBucket'; then
                            echo "❌ S3 버킷이 존재하지 않습니다: ${S3_BUCKET}"
                            exit 1
                        fi

                        # S3 버킷에 build 폴더 내용 동기화 (기존 파일 삭제)
                        aws s3 sync build/ ${S3_BUCKET} --delete --exact-timestamps

                        echo "📝 캐시 헤더를 설정합니다..."

                        # HTML 파일: 캐시 없음 (항상 최신 버전 로드)
                        aws s3 cp build/ ${S3_BUCKET} \
                            --recursive \
                            --exclude "*" \
                            --include "*.html" \
                            --metadata-directive REPLACE \
                            --cache-control "no-cache, no-store, must-revalidate"

                        # CSS/JS 파일: 1년 캐시 (해시된 파일명이므로 안전)
                        aws s3 cp build/ ${S3_BUCKET} \
                            --recursive \
                            --exclude "*" \
                            --include "*.css" \
                            --include "*.js" \
                            --metadata-directive REPLACE \
                            --cache-control "max-age=31536000, immutable"

                        # 이미지 파일: 1개월 캐시
                        aws s3 cp build/ ${S3_BUCKET} \
                            --recursive \
                            --exclude "*" \
                            --include "*.png" \
                            --include "*.jpg" \
                            --include "*.jpeg" \
                            --include "*.gif" \
                            --include "*.svg" \
                            --include "*.ico" \
                            --metadata-directive REPLACE \
                            --cache-control "max-age=2592000"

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