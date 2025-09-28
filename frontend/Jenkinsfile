pipeline {
    agent any

    tools {
        nodejs 'NodeJS-24'
    }

    environment {
        AWS_CREDENTIALS = 'jenkins-front-deploy-id'
        // Jenkins에 저장된 Vite 환경 변수 파일 credential ID
        REACT_ENV_CREDENTIAL_ID = 'vite-env-file'
        // S3 버킷 이름
        S3_BUCKET = 's3://leaper-bucket-631292868989'
        // CloudFront Distribution ID
        CLOUDFRONT_DISTRIBUTION_ID = 'E1O5DLQ6UA5PAQ'
        // AWS 기본 리전
        AWS_DEFAULT_REGION = 'ap-northeast-2'
    }

    stages {
        stage('Checkout') {
            steps {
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

        stage('Setup Environment Variables') {
            steps {
                withCredentials([file(credentialsId: 'vite-env-file', variable: 'ENV_FILE')]) {
                    sh '''
                        echo "🔧 Jenkins credential에서 Vite 환경 변수를 설정합니다..."

                        cd frontend

                        # Jenkins credential에서 .env 파일 복사
                        if [ -f "$ENV_FILE" ]; then
                            cp "$ENV_FILE" .env
                            echo "✅ Jenkins credential의 .env.front를 .env로 복사했습니다"
                        else
                            echo "❌ Jenkins credential 파일을 찾을 수 없습니다"
                            exit 1
                        fi

                        # .env 파일 내용 확인 (민감 정보 제외)
                        echo "🔍 .env 파일 검증:"
                        if [ -f ".env" ]; then
                            echo "✅ .env 파일이 생성되었습니다"
                            echo "📋 VITE_ 변수 개수: $(grep -c '^VITE_' .env || echo 0)"
                            echo "📝 파일 크기: $(wc -c < .env) bytes"
                        else
                            echo "❌ .env 파일 생성에 실패했습니다"
                            exit 1
                        fi
                    '''
                }
            }
        }

        stage('Build Vite App') {
            steps {
                sh '''
                    echo "🏗️ Vite 앱을 빌드합니다..."

                    # frontend 디렉토리로 이동
                    cd frontend

                    # Vite 앱 빌드
                    npm run build:skip-types

                    # 빌드 결과 확인 - Vite는 기본적으로 dist 디렉토리 사용
                    echo "📂 빌드 결과 확인:"
                    if [ -d "dist" ]; then
                        echo "dist 디렉토리 발견:"
                        ls -la dist/
                        echo "📊 빌드된 파일 개수: $(find dist -type f | wc -l)"
                        echo "✅ Vite 빌드 완료 (dist 폴더)"
                    else
                        echo "❌ dist 디렉토리를 찾을 수 없습니다"
                        echo "현재 디렉토리 구조:"
                        find . -maxdepth 2 -type d
                        exit 1
                    fi

                    # .env 파일이 빌드 결과에 포함되지 않았는지 확인
                    DEPLOY_DIR="dist"

                    if [ -f "$DEPLOY_DIR/.env" ]; then
                        echo "⚠️ 경고: .env 파일이 빌드 결과에 포함되어 있습니다. 제거합니다."
                        rm "$DEPLOY_DIR/.env"
                    fi

                    echo "🔒 보안 검사: .env 파일이 빌드 결과에 없음을 확인했습니다"
                '''
            }

            post {
                success {
                    echo '✅ Vite 앱 빌드가 완료되었습니다.'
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

                        # 1) S3에 전체 동기화 (MIME 자동 추론)
                        aws s3 sync $DEPLOY_DIR/ ${S3_BUCKET}/front --delete --exact-timestamps

                        echo "🔧 Content-Type 교체 작업 시작..."

                        # 2) index.html 은 반드시 text/html
                        aws s3 cp $DEPLOY_DIR/index.html ${S3_BUCKET}/front/index.html \
                            --content-type "text/html" --metadata-directive REPLACE

                        # 3) JS 파일(application/javascript) 강제 교체
                        find $DEPLOY_DIR -name "*.js" | while read file; do
                          key="front/${file#$DEPLOY_DIR/}"
                          echo "⚡ JS 교체 업로드: $key"
                          aws s3 cp "$file" "${S3_BUCKET}/$key" \
                              --content-type "application/javascript" \
                              --metadata-directive REPLACE
                        done

                        # 4) CSS 파일(text/css) 강제 교체
                        find $DEPLOY_DIR -name "*.css" | while read file; do
                          key="front/${file#$DEPLOY_DIR/}"
                          echo "🎨 CSS 교체 업로드: $key"
                          aws s3 cp "$file" "${S3_BUCKET}/$key" \
                              --content-type "text/css" \
                              --metadata-directive REPLACE
                        done

                        # 5) JSON 파일(application/json) 강제 교체
                        find $DEPLOY_DIR -name "*.json" | while read file; do
                          key="front/${file#$DEPLOY_DIR/}"
                          echo "📑 JSON 교체 업로드: $key"
                          aws s3 cp "$file" "${S3_BUCKET}/$key" \
                              --content-type "application/json" \
                              --metadata-directive REPLACE
                        done

                        echo "✅ Content-Type 교체 작업 완료"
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
        withAWS(credentials: "${AWS_CREDENTIALS}", region: "${AWS_DEFAULT_REGION}") {
            sh '''
                # AWS CLI PATH 설정
                if [ -d "$PWD/aws-cli/bin" ]; then
                    export PATH="$PWD/aws-cli/bin:$PATH"
                fi

                # AWS 페이저 비활성화
                export AWS_PAGER=""

                echo "🔍 배포된 파일들을 검증합니다..."

                BUCKET="leaper-bucket-631292868989"
                PREFIX="front"
                REGION="ap-northeast-2"

                # AWS 자격 증명 확인
                echo "현재 AWS 사용자:"
                aws sts get-caller-identity

                # 배포된 파일 목록 확인
                echo "📂 배포된 파일 목록:"
                aws s3 ls s3://$BUCKET/$PREFIX/ --recursive --region $REGION

                # index.html 확인
                if aws s3 ls s3://$BUCKET/$PREFIX/ --recursive --region $REGION | grep "index.html" >/dev/null; then
                    echo "✅ index.html 파일이 있습니다."
                else
                    echo "❌ index.html 파일을 찾을 수 없습니다."
                    exit 1
                fi

                # assets 폴더 확인
                if aws s3 ls s3://$BUCKET/$PREFIX/assets/ --region $REGION >/dev/null 2>&1; then
                    echo "✅ assets 폴더가 있습니다."
                else
                    echo "❌ assets 폴더를 찾을 수 없습니다."
                    exit 1
                fi

                echo "🎉 S3에 index.html과 assets 폴더가 정상적으로 배포되었습니다!"
            '''
        }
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
