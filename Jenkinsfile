pipeline {
    agent any

    environment {
        // AWS 자격 증명 ID (Jenkins Credentials에서 설정)
        AWS_CREDENTIALS = 'jenkins-front-deploy-id'

        // S3 버킷 이름
        S3_BUCKET = 's3://leaper-bucket-631292868989/'

        // CloudFront Distribution ID (선택사항)
        CLOUDFRONT_DISTRIBUTION_ID = 'E1O5DLQ6UA5PAQ'

        // Node.js 버전
        NODE_VERSION = '18'
    }

    stages {
        stage('Checkout') {
            steps {
                // Git 저장소에서 코드 체크아웃
                checkout scm
            }
        }

        stage('Setup Node.js') {
            steps {
                // Node.js 설치 및 설정
                sh '''
                    # nvm 사용하여 Node.js 설치 (nvm이 설치되어 있는 경우)
                    # curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
                    # source ~/.bashrc
                    # nvm install ${NODE_VERSION}
                    # nvm use ${NODE_VERSION}

                    # 또는 직접 Node.js 버전 확인
                    node --version
                    npm --version
                '''
            }
        }

        stage('Install Dependencies') {
            steps {
                // package.json 의존성 설치
                sh '''
                    npm ci --only=production
                '''
            }
        }

        stage('Build React App') {
            steps {
                // React 앱 빌드
                sh '''
                    npm run build
                '''
            }

            post {
                success {
                    // 빌드 성공 시 build 폴더 아카이브
                    archiveArtifacts artifacts: 'build/**/*', fingerprint: true
                }
            }
        }

        stage('Deploy to S3') {
            steps {
                withAWS(credentials: "${AWS_CREDENTIALS}", region: 'us-east-1') {
                    script {
                        // S3에 파일 업로드
                        sh '''
                            # S3 버킷에 build 폴더 내용 동기화
                            aws s3 sync build/ ${S3_BUCKET} --delete --exact-timestamps

                            # 캐시 설정 (선택사항)
                            # HTML 파일: 캐시 없음
                            aws s3 cp build/ ${S3_BUCKET} --recursive --exclude "*" --include "*.html" --cache-control "no-cache, no-store, must-revalidate"

                            # CSS/JS 파일: 1년 캐시
                            aws s3 cp build/ ${S3_BUCKET} --recursive --exclude "*" --include "*.css" --include "*.js" --cache-control "max-age=31536000"

                            # 이미지 파일: 1개월 캐시
                            aws s3 cp build/ ${S3_BUCKET} --recursive --exclude "*" --include "*.png" --include "*.jpg" --include "*.jpeg" --include "*.gif" --include "*.svg" --cache-control "max-age=2592000"
                        '''
                    }
                }
            }
        }

        stage('Invalidate CloudFront Cache') {
            when {
                // CloudFront Distribution ID가 설정된 경우에만 실행
                expression { env.CLOUDFRONT_DISTRIBUTION_ID != null && env.CLOUDFRONT_DISTRIBUTION_ID != '' }
            }
            steps {
                withAWS(credentials: "${AWS_CREDENTIALS}", region: 'us-east-1') {
                    script {
                        // CloudFront 캐시 무효화
                        sh '''
                            aws cloudfront create-invalidation --distribution-id ${CLOUDFRONT_DISTRIBUTION_ID} --paths "/*"
                        '''
                    }
                }
            }
        }
    }

    post {
        always {
            // 빌드 후 정리
            cleanWs()
        }

        success {
            echo '✅ React 앱이 성공적으로 S3에 배포되었습니다!'
            // 슬랙 알림 등 추가 가능
            // slackSend channel: '#deployments',
            //           color: 'good',
            //           message: "✅ ${env.JOB_NAME} - ${env.BUILD_NUMBER} 배포 성공!"
        }

        failure {
            echo '❌ 배포에 실패했습니다.'
            // 실패 시 알림
            // slackSend channel: '#deployments',
            //           color: 'danger',
            //           message: "❌ ${env.JOB_NAME} - ${env.BUILD_NUMBER} 배포 실패!"
        }
    }
}