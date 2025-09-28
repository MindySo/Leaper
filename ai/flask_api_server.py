"""
Flask API Server for Comment Analysis Pipeline (Process-Per-Request)
각 요청마다 새로운 프로세스로 analysis_server를 실행하여 메모리 누수 방지
"""

from flask import Flask, request, jsonify
from datetime import datetime, date
import os
import json
import traceback
import subprocess
import tempfile
import sys
from dotenv import load_dotenv

# 기본 DB 접근을 위한 import (가벼운 조회용)
from mysql_connector import DatabaseManager

# 환경변수 로드
load_dotenv()

app = Flask(__name__)

# 가벼운 DB 매니저 (PlatformAccount 조회용)
db_manager = None

def get_db_manager():
    """데이터베이스 매니저 인스턴스 반환 (가벼운 조회용)"""
    global db_manager
    if db_manager is None:
        try:
            db_manager = DatabaseManager()
            print("✅ Database Manager initialized for queries")
        except Exception as e:
            print(f"❌ Failed to initialize Database Manager: {e}")
            raise
    
    return db_manager

def find_platform_account_id(external_account_id, platform_type_id):
    """
    externalAccountId와 platformTypeId로 PlatformAccount 조회
    """
    try:
        db = get_db_manager()
        
        query = """
        SELECT pa.platform_account_id 
        FROM platform_account pa 
        JOIN platform_type pt ON pa.platform_type_id = pt.platform_type_id
        WHERE pa.external_account_id = %s 
        AND pt.platform_type_id = %s 
        AND pa.is_deleted = false
        """
        
        result = db.execute(query, (external_account_id, platform_type_id), fetch=True)
        
        if result:
            platform_account_id = result[0]
            print(f"✅ Found platform_account_id: {platform_account_id}")
            return platform_account_id
        else:
            print(f"❌ No platform account found for {external_account_id}")
            return None
            
    except Exception as e:
        print(f"❌ Error finding platform account: {e}")
        return None

def run_analysis_process(analysis_type, **kwargs):
    """
    별도 프로세스에서 분석 실행
    
    Args:
        analysis_type (str): 'platform_account', 'content_batch', 'batch_optimized'
        **kwargs: 분석에 필요한 파라미터들
    
    Returns:
        dict: 분석 결과
    """
    try:
        # 임시 파일로 파라미터 전달
        with tempfile.NamedTemporaryFile(mode='w', suffix='.json', delete=False) as f:
            params = {
                'analysis_type': analysis_type,
                **kwargs
            }
            json.dump(params, f, default=str)
            temp_file = f.name
        
        print(f"🔄 Starting analysis process: {analysis_type}")
        print(f"📁 Parameters file: {temp_file}")
        
        # Python 스크립트로 별도 프로세스 실행
        script_path = os.path.join(os.path.dirname(__file__), 'analysis_runner.py')
        
        # subprocess로 실행
        result = subprocess.run([
            sys.executable, script_path, temp_file
        ], capture_output=True, text=True, timeout=3600)  # 1시간 타임아웃
        
        # 임시 파일 정리
        try:
            os.unlink(temp_file)
        except:
            pass
        
        if result.returncode == 0:
            # 성공적으로 완료
            try:
                analysis_result = json.loads(result.stdout)
                print(f"✅ Analysis process completed successfully")
                return analysis_result
            except json.JSONDecodeError:
                print(f"❌ Failed to parse analysis result: {result.stdout}")
                return {
                    'success': False,
                    'error': 'Failed to parse analysis result',
                    'stdout': result.stdout,
                    'stderr': result.stderr
                }
        else:
            # 프로세스 실행 실패
            print(f"❌ Analysis process failed with code {result.returncode}")
            print(f"STDERR: {result.stderr}")
            return {
                'success': False,
                'error': f'Analysis process failed with code {result.returncode}',
                'stderr': result.stderr,
                'stdout': result.stdout
            }
    
    except subprocess.TimeoutExpired:
        print(f"❌ Analysis process timed out")
        return {
            'success': False,
            'error': 'Analysis process timed out (1 hour limit)',
            'timeout': True
        }
    
    except Exception as e:
        print(f"❌ Error running analysis process: {e}")
        traceback.print_exc()
        return {
            'success': False,
            'error': f'Failed to run analysis process: {str(e)}'
        }

@app.route('/health', methods=['GET'])
def health_check():
    """서버 상태 확인"""
    try:
        # 데이터베이스 연결 확인
        db = get_db_manager()
        
        return jsonify({
            'status': 'healthy',
            'timestamp': datetime.now().isoformat(),
            'database': 'connected',
            'mode': 'process_per_request'
        }), 200
    
    except Exception as e:
        return jsonify({
            'status': 'unhealthy',
            'error': str(e),
            'timestamp': datetime.now().isoformat()
        }), 500

@app.route('/api/analysis/platform-account', methods=['POST'])
def analyze_platform_account():
    """
    플랫폼 계정 분석 API (별도 프로세스 실행)
    """
    try:
        # 요청 데이터 검증
        data = request.get_json()
        if not data:
            return jsonify({'error': 'Request body is required'}), 400
        
        external_account_id = data.get('external_account_id')
        platform_type_id = data.get('platform_type_id')
        target_date_str = data.get('target_date')
        
        if not external_account_id or not platform_type_id:
            return jsonify({
                'error': 'external_account_id and platform_type_id are required'
            }), 400
        
        # 날짜 처리
        if target_date_str:
            try:
                target_date = datetime.strptime(target_date_str, '%Y-%m-%d').date()
            except ValueError:
                return jsonify({
                    'error': 'target_date must be in YYYY-MM-DD format'
                }), 400
        else:
            target_date = date.today()
        
        print(f"🔍 Analyzing platform account: {external_account_id} ({platform_type_id})")
        
        # 1. PlatformAccount 조회
        platform_account_id = find_platform_account_id(external_account_id, platform_type_id)
        
        if not platform_account_id:
            return jsonify({
                'error': f'Platform account not found for external_account_id: {external_account_id}, platform_type_id: {platform_type_id}'
            }), 404
        
        # 2. 별도 프로세스에서 분석 실행
        analysis_result = run_analysis_process(
            'platform_account',
            platform_account_id=platform_account_id,
            target_date=str(target_date)
        )
        
        # 3. 결과 반환
        response = {
            'platform_account_id': platform_account_id,
            'external_account_id': external_account_id,
            'platform_type_id': platform_type_id,
            'target_date': str(target_date),
            'analysis_result': analysis_result,
            'execution_mode': 'separate_process',
            'timestamp': datetime.now().isoformat()
        }
        
        status_code = 200 if analysis_result.get('success') else 500
        return jsonify(response), status_code
        
    except Exception as e:
        print(f"❌ Platform account analysis error: {e}")
        traceback.print_exc()
        
        return jsonify({
            'error': 'Internal server error',
            'message': str(e),
            'timestamp': datetime.now().isoformat()
        }), 500

@app.route('/api/analysis/content-batch', methods=['POST'])
def analyze_content_batch():
    """
    컨텐츠 배치 분석 API (별도 프로세스 실행)
    """
    try:
        # 요청 데이터 검증
        data = request.get_json()
        if not data:
            return jsonify({'error': 'Request body is required'}), 400
        
        platform = data.get('platform')
        start_content_id = data.get('start_content_id')
        max_count = data.get('max_count')
        target_date_str = data.get('target_date')
        
        if not platform or start_content_id is None or max_count is None:
            return jsonify({
                'error': 'platform, start_content_id, and max_count are required'
            }), 400
        
        # 데이터 타입 검증
        try:
            start_content_id = int(start_content_id)
            max_count = int(max_count)
        except (ValueError, TypeError):
            return jsonify({
                'error': 'start_content_id and max_count must be integers'
            }), 400
        
        # 날짜 처리
        if target_date_str:
            try:
                target_date = datetime.strptime(target_date_str, '%Y-%m-%d').date()
            except ValueError:
                return jsonify({
                    'error': 'target_date must be in YYYY-MM-DD format'
                }), 400
        else:
            target_date = date.today()
        
        print(f"🔍 Analyzing content batch: {platform}, start_id: {start_content_id}")
        
        # 별도 프로세스에서 분석 실행
        analysis_result = run_analysis_process(
            'content_batch',
            platform=platform,
            start_content_id=start_content_id,
            max_count=max_count,
            target_date=str(target_date)
        )
        
        # 결과 반환
        response = {
            'platform': platform,
            'start_content_id': start_content_id,
            'max_count': max_count,
            'target_date': str(target_date),
            'analysis_result': analysis_result,
            'execution_mode': 'separate_process',
            'timestamp': datetime.now().isoformat()
        }
        
        status_code = 200 if analysis_result.get('success') else 500
        return jsonify(response), status_code
        
    except Exception as e:
        print(f"❌ Content batch analysis error: {e}")
        traceback.print_exc()
        
        return jsonify({
            'error': 'Internal server error',
            'message': str(e),
            'timestamp': datetime.now().isoformat()
        }), 500

@app.route('/api/analysis/batch-optimized', methods=['POST'])
def analyze_batch_optimized():
    """
    배치 최적화 분석 API (별도 프로세스 실행)
    """
    try:
        # 요청 데이터 검증
        data = request.get_json()
        if not data:
            return jsonify({'error': 'Request body is required'}), 400
        
        platform = data.get('platform')
        target_date_str = data.get('target_date')
        batch_size = data.get('batch_size', 50)
        
        if not platform:
            return jsonify({'error': 'platform is required'}), 400
        
        # 배치 사이즈 검증
        try:
            batch_size = int(batch_size)
            if batch_size <= 0:
                raise ValueError("batch_size must be positive")
        except (ValueError, TypeError):
            return jsonify({
                'error': 'batch_size must be a positive integer'
            }), 400
        
        # 날짜 처리
        if target_date_str:
            try:
                target_date = datetime.strptime(target_date_str, '%Y-%m-%d').date()
            except ValueError:
                return jsonify({
                    'error': 'target_date must be in YYYY-MM-DD format'
                }), 400
        else:
            target_date = date.today()
        
        print(f"🔍 Running batch optimized analysis: {platform}")
        
        # 별도 프로세스에서 분석 실행
        analysis_result = run_analysis_process(
            'batch_optimized',
            platform=platform,
            target_date=str(target_date),
            batch_size=batch_size
        )
        
        # 결과 반환
        response = {
            'platform': platform,
            'target_date': str(target_date),
            'batch_size': batch_size,
            'analysis_result': analysis_result,
            'execution_mode': 'separate_process',
            'timestamp': datetime.now().isoformat()
        }
        
        status_code = 200 if analysis_result.get('success') else 500
        return jsonify(response), status_code
        
    except Exception as e:
        print(f"❌ Batch optimized analysis error: {e}")
        traceback.print_exc()
        
        return jsonify({
            'error': 'Internal server error',
            'message': str(e),
            'timestamp': datetime.now().isoformat()
        }), 500

@app.route('/api/platform-account/search', methods=['GET'])
def search_platform_account():
    """플랫폼 계정 조회 API (디버깅용)"""
    try:
        external_account_id = request.args.get('external_account_id')
        platform_type_id = request.args.get('platform_type_id')
        
        if not external_account_id or not platform_type_id:
            return jsonify({
                'error': 'external_account_id and platform_type_id query parameters are required'
            }), 400
        
        platform_account_id = find_platform_account_id(external_account_id, platform_type_id)
        
        if platform_account_id:
            return jsonify({
                'found': True,
                'platform_account_id': platform_account_id,
                'external_account_id': external_account_id,
                'platform_type_id': platform_type_id,
                'timestamp': datetime.now().isoformat()
            }), 200
        else:
            return jsonify({
                'found': False,
                'external_account_id': external_account_id,
                'platform_type_id': platform_type_id,
                'timestamp': datetime.now().isoformat()
            }), 404
            
    except Exception as e:
        print(f"❌ Platform account search error: {e}")
        
        return jsonify({
            'error': 'Internal server error',
            'message': str(e),
            'timestamp': datetime.now().isoformat()
        }), 500

@app.errorhandler(404)
def not_found(error):
    return jsonify({
        'error': 'Endpoint not found',
        'message': 'The requested endpoint does not exist',
        'timestamp': datetime.now().isoformat()
    }), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({
        'error': 'Internal server error',
        'message': 'An unexpected error occurred',
        'timestamp': datetime.now().isoformat()
    }), 500

if __name__ == '__main__':
    print("=" * 70)
    print("🚀 COMMENT ANALYSIS API SERVER (Process-Per-Request)")
    print("=" * 70)
    
    # 서버 설정
    host = os.getenv('FLASK_HOST', '0.0.0.0')
    port = int(os.getenv('FLASK_PORT', 5000))
    debug = os.getenv('FLASK_DEBUG', 'False').lower() == 'true'
    
    print(f"🌐 Server configuration:")
    print(f"   Host: {host}")
    print(f"   Port: {port}")
    print(f"   Debug: {debug}")
    print(f"   Mode: Process-per-request (Memory leak safe)")
    
    try:
        # 초기 DB 연결 확인
        print("\n🔧 Initializing lightweight components...")
        get_db_manager()
        print("✅ Database connection verified")
        
        # analysis_runner.py 존재 확인
        runner_path = os.path.join(os.path.dirname(__file__), 'analysis_runner.py')
        if not os.path.exists(runner_path):
            print(f"❌ Warning: analysis_runner.py not found at {runner_path}")
            print("   Please create analysis_runner.py for process execution")
        
        print("\n📋 Available endpoints:")
        print("   GET  /health                        - Health check")
        print("   GET  /api/platform-account/search   - Search platform account")
        print("   POST /api/analysis/platform-account - Analyze platform account")
        print("   POST /api/analysis/content-batch    - Analyze content batch")
        print("   POST /api/analysis/batch-optimized  - Batch optimized analysis")
        print("\n⚡ Each analysis runs in a separate process (memory leak safe)")
        
        print("\n🚀 Starting Flask server...")
        app.run(host=host, port=port, debug=debug, threaded=True)
        
    except Exception as e:
        print(f"❌ Failed to start server: {e}")
        traceback.print_exc()
    finally:
        # 가벼운 리소스만 정리
        if db_manager:
            try:
                db_manager.get_connector().close()
                print("✅ Database connection closed")
            except:
                pass