"""
Analysis Runner Script
별도 프로세스에서 분석을 실행하는 스크립트
파일 디스크립터 누수 방지를 위해 프로세스 종료 시 모든 리소스 해제
"""

import sys
import json
import os
import traceback
from datetime import datetime, date
from dotenv import load_dotenv

# 환경변수 로드
load_dotenv()

def run_platform_account_analysis(platform_account_id, target_date):
    """플랫폼 계정 분석 실행"""
    try:
        from analysis_server import IntegratedCommentAnalysisServer
        
        print(f"🔧 Initializing Analysis Server for platform account {platform_account_id}")
        server = IntegratedCommentAnalysisServer()
        
        # 감성분석 모델 설정
        if not server.setup_sentiment_model():
            raise Exception("Failed to setup sentiment model")
        
        print(f"🚀 Starting platform account analysis...")
        
        # 날짜 변환
        if isinstance(target_date, str):
            target_date = datetime.strptime(target_date, '%Y-%m-%d').date()
        
        # 분석 실행
        result = server.run_platform_account_analysis_pipeline(
            platform_account_id=platform_account_id,
            target_date=target_date
        )
        
        print(f"✅ Platform account analysis completed")
        return result
        
    except Exception as e:
        print(f"❌ Platform account analysis failed: {e}")
        traceback.print_exc()
        return {
            'success': False,
            'error': str(e),
            'traceback': traceback.format_exc()
        }
    finally:
        # 리소스 정리
        try:
            if 'server' in locals():
                server.cleanup()
                print("🧹 Server cleanup completed")
        except Exception as cleanup_error:
            print(f"Warning: Cleanup error: {cleanup_error}")

def run_content_batch_analysis(platform, start_content_id, max_count, target_date):
    """컨텐츠 배치 분석 실행"""
    try:
        from analysis_server import IntegratedCommentAnalysisServer
        
        print(f"🔧 Initializing Analysis Server for content batch")
        server = IntegratedCommentAnalysisServer()
        
        # 감성분석 모델 설정
        if not server.setup_sentiment_model():
            raise Exception("Failed to setup sentiment model")
        
        print(f"🚀 Starting content batch analysis...")
        
        # 날짜 변환
        if isinstance(target_date, str):
            target_date = datetime.strptime(target_date, '%Y-%m-%d').date()
        
        # 분석 실행
        result = server.run_content_batch_analysis_pipeline(
            platform=platform,
            start_content_id=int(start_content_id),
            max_count=int(max_count),
            target_date=target_date
        )
        
        print(f"✅ Content batch analysis completed")
        return result
        
    except Exception as e:
        print(f"❌ Content batch analysis failed: {e}")
        traceback.print_exc()
        return {
            'success': False,
            'error': str(e),
            'traceback': traceback.format_exc()
        }
    finally:
        # 리소스 정리
        try:
            if 'server' in locals():
                server.cleanup()
                print("🧹 Server cleanup completed")
        except Exception as cleanup_error:
            print(f"Warning: Cleanup error: {cleanup_error}")

def run_batch_optimized_analysis(platform, target_date, batch_size):
    """배치 최적화 분석 실행"""
    try:
        from analysis_server import IntegratedCommentAnalysisServer
        
        print(f"🔧 Initializing Analysis Server for batch optimized analysis")
        server = IntegratedCommentAnalysisServer()
        
        # 감성분석 모델 설정
        if not server.setup_sentiment_model():
            raise Exception("Failed to setup sentiment model")
        
        print(f"🚀 Starting batch optimized analysis...")
        
        # 날짜 변환
        if isinstance(target_date, str):
            target_date = datetime.strptime(target_date, '%Y-%m-%d').date()
        
        # 분석 실행
        result = server.run_batch_optimized_pipeline(
            platform=platform,
            target_date=target_date,
            batch_size=int(batch_size)
        )
        
        print(f"✅ Batch optimized analysis completed")
        return result
        
    except Exception as e:
        print(f"❌ Batch optimized analysis failed: {e}")
        traceback.print_exc()
        return {
            'success': False,
            'error': str(e),
            'traceback': traceback.format_exc()
        }
    finally:
        # 리소스 정리
        try:
            if 'server' in locals():
                server.cleanup()
                print("🧹 Server cleanup completed")
        except Exception as cleanup_error:
            print(f"Warning: Cleanup error: {cleanup_error}")

def main():
    """메인 실행 함수"""
    if len(sys.argv) != 2:
        print("Usage: python analysis_runner.py <params_file>")
        sys.exit(1)
    
    params_file = sys.argv[1]
    
    try:
        # 파라미터 파일 읽기
        with open(params_file, 'r') as f:
            params = json.load(f)
        
        analysis_type = params.get('analysis_type')
        
        print(f"=" * 50)
        print(f"🚀 ANALYSIS RUNNER - {analysis_type.upper()}")
        print(f"=" * 50)
        print(f"📁 Parameters: {params}")
        print(f"🕐 Start time: {datetime.now().isoformat()}")
        
        # 분석 타입에 따라 실행
        if analysis_type == 'platform_account':
            result = run_platform_account_analysis(
                platform_account_id=params['platform_account_id'],
                target_date=params['target_date']
            )
        
        elif analysis_type == 'content_batch':
            result = run_content_batch_analysis(
                platform=params['platform'],
                start_content_id=params['start_content_id'],
                max_count=params['max_count'],
                target_date=params['target_date']
            )
        
        elif analysis_type == 'batch_optimized':
            result = run_batch_optimized_analysis(
                platform=params['platform'],
                target_date=params['target_date'],
                batch_size=params['batch_size']
            )
        
        else:
            result = {
                'success': False,
                'error': f'Unknown analysis type: {analysis_type}'
            }
        
        # 결과를 JSON으로 출력 (Flask 서버가 읽을 수 있도록)
        print(json.dumps(result, default=str))
        
        # 성공/실패에 따른 exit code
        sys.exit(0 if result.get('success', False) else 1)
        
    except Exception as e:
        print(f"❌ Analysis runner error: {e}")
        traceback.print_exc()
        
        error_result = {
            'success': False,
            'error': str(e),
            'traceback': traceback.format_exc()
        }
        
        print(json.dumps(error_result, default=str))
        sys.exit(1)
    
    finally:
        # 전역 리소스 정리
        try:
            # 임시 파일들 정리
            import glob
            temp_files = glob.glob("temp_*")
            cleaned = 0
            for temp_file in temp_files:
                try:
                    os.remove(temp_file)
                    cleaned += 1
                except:
                    pass
            
            if cleaned > 0:
                print(f"🧹 Cleaned {cleaned} temporary files", file=sys.stderr)
            
            # 가비지 컬렉션 강제 실행
            import gc
            gc.collect()
            
            print(f"🏁 Process cleanup completed", file=sys.stderr)
            print(f"🕐 End time: {datetime.now().isoformat()}", file=sys.stderr)
            
        except Exception as cleanup_error:
            print(f"Warning: Final cleanup error: {cleanup_error}", file=sys.stderr)

if __name__ == "__main__":
    main()