import mysql.connector
from mysql.connector import Error, pooling
import os
import sqlite3
import json
from datetime import datetime
import threading
from contextlib import contextmanager
from dotenv import load_dotenv
load_dotenv()

class MySQLConnector:
    """MySQL 연결 관리 클래스"""
    
    def __init__(self, use_pool=True, pool_size=5):
        self.connection_config = {
            'host': os.getenv('MYSQL_HOST', 'localhost'),
            'user': os.getenv('MYSQL_USER', 'root'),
            'password': os.getenv('MYSQL_PASSWORD', ''),
            'database': os.getenv('MYSQL_DATABASE', 'test'),
            'charset': 'utf8mb4',
            'collation': 'utf8mb4_unicode_ci',
            'port': int(os.getenv('MYSQL_PORT', 3306)),
            'autocommit': False,
            'connection_timeout': 10,
            'raise_on_warnings': True
        }
        
        print(f"🔍 MySQL connection config:")
        print(f"  Host: {self.connection_config['host']}")
        print(f"  Port: {self.connection_config['port']}")
        print(f"  User: {self.connection_config['user']}")
        print(f"  Database: {self.connection_config['database']}")
        
        self.use_pool = use_pool
        self.pool_size = pool_size
        self.connection_pool = None
        self.single_connection = None
        self.is_connected = False
        self.fallback_db = None
        self._temp_connections = []  # 임시 연결들 추적
        self._connection_lock = threading.Lock()  # 연결 관리용 락
        
        # 연결 시도
        if not self.connect():
            print("MySQL connection failed, setting up SQLite fallback...")
    
    def connect(self):
        """MySQL 연결"""
        try:
            print(f"🔄 Attempting MySQL connection...")
            
            if self.use_pool:
                # 커넥션 풀 사용
                pool_config = self.connection_config.copy()
                pool_config.update({
                    'pool_name': 'mysql_pool',
                    'pool_size': self.pool_size,
                    'pool_reset_session': True
                })
                
                print(f"🔄 Creating connection pool...")
                self.connection_pool = pooling.MySQLConnectionPool(**pool_config)
                print(f"SUCCESS: MySQL connection pool created (size: {self.pool_size})")
                
                # 풀에서 실제 연결 테스트
                print(f"🔄 Testing pool connection...")
                try:
                    test_conn = self.connection_pool.get_connection()
                    self.is_connected = True
                    if test_conn:
                        print("✅ Successfully got connection from pool")
                        test_conn.close()  # 풀에 반환
                    else:
                        print("❌ Failed to get connection from pool")
                        return False
                except Exception as pool_error:
                    print(f"❌ Pool connection error: {pool_error}")
                    return False
                    
            else:
                # 단일 연결 사용
                print(f"🔄 Creating single connection...")
                self.single_connection = mysql.connector.connect(**self.connection_config)
                self.is_connected = True
                print("SUCCESS: MySQL single connection established")
            
            # 연결 테스트
            if self.test_connection():
                print("✅ MySQL connection test passed")
                return True
            else:
                print("❌ MySQL connection test failed")
                return False
                
        except Error as e:
            print(f"❌ MySQL Error: {e}")
            self._handle_connection_error(e)
            return False
        except Exception as e:
            print(f"❌ Unexpected error: {e}")
            return False
    
    def test_connection(self):
        """연결 테스트"""
        try:
            print("🔄 Testing database connection...")
            with self.get_connection() as conn:
                if conn is None:
                    print("❌ Connection test failed: No connection available")
                    return False
                    
                print("✅ Got connection, executing test query...")
                cursor = conn.cursor()
                cursor.execute("SELECT 1 as test")
                result = cursor.fetchone()
                cursor.close()
                
                print(f"✅ Test query result: {result}")
                return True
                
        except Exception as e:
            print(f"❌ Connection test failed: {e}")
            return False
    
    @contextmanager
    def get_connection(self):
        """컨텍스트 매니저로 연결 관리 - 메모리 누수 방지 강화"""
        conn = None
        cursor = None
        try:
            if self.is_connected:
                print("🔄 Getting MySQL connection...")
                if self.use_pool and self.connection_pool:
                    try:
                        conn = self.connection_pool.get_connection()
                        # 연결 상태 확인
                        if conn and not conn.is_connected():
                            try:
                                conn.reconnect(attempts=3, delay=1)
                            except Exception as reconnect_error:
                                print(f"⚠️ Reconnection failed: {reconnect_error}")
                                conn = None
                        print(f"✅ Got connection from pool: {conn is not None}")
                    except Exception as e:
                        print(f"⚠️ Failed to get connection from pool: {e}")
                        conn = None
                elif not self.use_pool and self.single_connection:
                    # 단일 연결 상태 확인
                    if not self.single_connection.is_connected():
                        try:
                            self.single_connection.reconnect()
                        except:
                            self.single_connection = None
                            conn = None
                    else:
                        conn = self.single_connection
                    print(f"✅ Using single connection: {conn is not None}")
                else:
                    print("⚠️ No valid MySQL connection configuration")
                    conn = None
            else:
                # Fallback to SQLite
                print("🔄 Using SQLite fallback...")
                conn = self.fallback_db
            
            yield conn
            
        except Exception as e:
            print(f"⚠️ Connection context error: {e}")
            if conn:
                try:
                    # 트랜잭션이 있다면 롤백
                    if hasattr(conn, 'in_transaction') and conn.in_transaction:
                        conn.rollback()
                except Exception as rollback_error:
                    print(f"Warning: Rollback failed: {rollback_error}")
            raise e
        finally:
            # 연결 정리 강화 - 커서도 함께 정리
            if conn and self.use_pool and self.is_connected:
                try:
                    # 열린 커서들 정리
                    if hasattr(conn, '_cursors'):
                        for cursor_ref in list(conn._cursors):
                            try:
                                cursor = cursor_ref()
                                if cursor and not cursor._closed:
                                    cursor.close()
                            except:
                                pass
                    
                    # 트랜잭션 정리
                    if hasattr(conn, 'in_transaction') and conn.in_transaction:
                        try:
                            conn.rollback()
                        except:
                            pass
                    
                    # 연결을 풀에 반환
                    conn.close()
                    print("✅ Connection returned to pool with cursor cleanup")
                    
                except Exception as cleanup_error:
                    print(f"Warning: Enhanced connection cleanup failed: {cleanup_error}")
                    # 강제로 연결 종료
                    try:
                        if hasattr(conn, 'is_connected') and conn.is_connected():
                            conn.disconnect()
                    except:
                        pass
    
    def execute_query(self, query, params=None, fetch=False, fetchall=False):
        """쿼리 실행 - 커서 관리 강화"""
        cursor = None
        try:
            print(f"🔄 Executing query: {query[:50]}...")
            with self.get_connection() as conn:
                if conn is None:
                    raise Exception("No database connection available")
                    
                cursor = conn.cursor()
                
                if params:
                    cursor.execute(query, params)
                else:
                    cursor.execute(query)
                
                result = None
                if fetch:
                    result = cursor.fetchone()
                elif fetchall:
                    result = cursor.fetchall()
                
                # 커서 명시적 정리
                cursor.close()
                cursor = None
                
                # 커밋은 연결 레벨에서
                if hasattr(conn, 'commit'):
                    conn.commit()
                
                print(f"✅ Query executed successfully")
                return result
                
        except Exception as e:
            print(f"⚠️ Execute query error: {e}")
            # 오류 시 커서 정리
            if cursor:
                try:
                    cursor.close()
                except:
                    pass
            raise e
    
    def execute_many(self, query, data_list):
        """배치 쿼리 실행 - 커서 관리 강화"""
        cursor = None
        try:
            print(f"🔄 Executing batch query with {len(data_list)} items...")
            with self.get_connection() as conn:
                if conn is None:
                    raise Exception("No database connection available")
                    
                cursor = conn.cursor()
                cursor.executemany(query, data_list)
                
                # 커서 명시적 정리
                cursor.close()
                cursor = None
                
                # 커밋은 연결 레벨에서
                if hasattr(conn, 'commit'):
                    conn.commit()
                
                print(f"✅ Batch query executed successfully")
                return True
                
        except Exception as e:
            print(f"⚠️ Execute many error: {e}")
            # 오류 시 커서 정리
            if cursor:
                try:
                    cursor.close()
                except:
                    pass
            raise e
    
    def setup_sqlite_fallback(self, db_path=None, ddl=None):
        """SQLite fallback 설정"""
        try:
            print("🔄 Setting up SQLite fallback...")
            
            # 기본값 설정
            if db_path is None:
                db_path = os.getenv('SQLITE_DB_PATH', './comment_insights.db')
            
            if ddl is None:
                ddl = """
                CREATE TABLE IF NOT EXISTS content_comment_insight (
                    content_comment_insight_id INTEGER PRIMARY KEY AUTOINCREMENT,
                    content_id INTEGER NOT NULL,
                    positive_comment_json TEXT NULL,
                    negative_comment_json TEXT NULL,
                    like_score DECIMAL(5,2) NULL,
                    summary_text TEXT NULL,
                    keywords_json TEXT NULL,
                    model_version VARCHAR(64) NULL,
                    snapshot_date DATE NOT NULL,
                    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                
                CREATE TABLE IF NOT EXISTS content (
                    content_id INTEGER PRIMARY KEY,
                    published_at DATETIME,
                    platform_type_id VARCHAR(50),
                    snapshot_date DATE,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                );
                """
            
            print(f"📁 SQLite database path: {db_path}")
            self.fallback_db = sqlite3.connect(db_path, check_same_thread=False)
            self.is_connected = False  # SQLite 사용 중임을 표시
            cursor = self.fallback_db.cursor()

            # 여러 테이블 생성 (세미콜론으로 분리된 DDL 처리)
            ddl_statements = ddl.split(';')
            for statement in ddl_statements:
                statement = statement.strip()
                if statement:
                    cursor.execute(statement)

            self.fallback_db.commit()
            cursor.close()
            print("✅ SQLite fallback connection established")
            return True
            
        except Exception as e:
            print(f"❌ SQLite fallback error: {e}")
            return False
    
    def _handle_connection_error(self, error):
        """연결 에러 처리"""
        print(f"🔍 Analyzing connection error...")
        if hasattr(error, 'errno'):
            if error.errno == 2003:
                print("💡 MySQL server is not accessible. Check if MySQL is running and host/port are correct.")
            elif error.errno == 1045:
                print("💡 Access denied. Check username and password.")
            elif error.errno == 1049:
                print("💡 Database does not exist. Check database name.")
            elif error.errno == 2013:
                print("💡 Lost connection to MySQL server.")
            else:
                print(f"💡 MySQL error code: {error.errno}")
        else:
            print(f"💡 Generic error: {error}")
    
    def reconnect(self):
        """재연결 시도"""
        print("🔄 Attempting to reconnect...")
        self.close()
        return self.connect()
    
    def cleanup_idle_connections(self):
        """유휴 커넥션 정리 - 커서까지 포함한 강화된 정리"""
        try:
            print("🔧 Enhanced MySQL connections cleanup...")
            
            # 임시 연결들 정리
            with self._connection_lock:
                for temp_conn in self._temp_connections[:]:  # 복사본으로 순회
                    try:
                        # 연결의 모든 커서 정리
                        if hasattr(temp_conn, '_cursors'):
                            for cursor_ref in list(temp_conn._cursors):
                                try:
                                    cursor = cursor_ref()
                                    if cursor and not cursor._closed:
                                        cursor.close()
                                except:
                                    pass
                        
                        # 트랜잭션 정리
                        if temp_conn.is_connected():
                            if hasattr(temp_conn, 'in_transaction') and temp_conn.in_transaction:
                                temp_conn.rollback()
                            temp_conn.close()
                        
                        self._temp_connections.remove(temp_conn)
                        
                    except Exception as e:
                        print(f"Warning: Failed to clean temp connection: {e}")
                        try:
                            self._temp_connections.remove(temp_conn)
                        except:
                            pass
            
            # 커넥션 풀이 있는 경우 고급 정리
            if self.use_pool and self.connection_pool and self.is_connected:
                try:
                    # 풀에서 연결을 가져와서 상태 확인 후 다시 반환
                    # 이 과정에서 끊어진 연결들이 자동으로 정리됨
                    test_connections = []
                    
                    # 최대 3개 연결만 테스트 (전체 풀을 방해하지 않기 위해)
                    for i in range(min(3, self.pool_size)):
                        try:
                            conn = self.connection_pool.get_connection()
                            if conn and conn.is_connected():
                                # 간단한 테스트 쿼리와 커서 정리
                                cursor = None
                                try:
                                    cursor = conn.cursor()
                                    cursor.execute("SELECT 1")
                                    cursor.fetchone()
                                    cursor.close()
                                    cursor = None
                                except Exception as cursor_error:
                                    print(f"Cursor test failed: {cursor_error}")
                                    if cursor:
                                        try:
                                            cursor.close()
                                        except:
                                            pass
                                
                                test_connections.append(conn)
                            else:
                                # 끊어진 연결은 버림
                                if conn:
                                    try:
                                        conn.close()
                                    except:
                                        pass
                        except Exception as e:
                            print(f"Pool connection test failed: {e}")
                            continue
                    
                    # 테스트한 연결들을 다시 풀에 반환
                    for conn in test_connections:
                        try:
                            conn.close()  # 풀에 반환
                        except:
                            pass
                    
                    print(f"✅ Enhanced connection pool optimized ({len(test_connections)} connections verified)")
                    
                except Exception as e:
                    print(f"Warning: Enhanced pool optimization failed: {e}")
            
            print("🔧 Enhanced idle connections cleanup completed")
            return True
            
        except Exception as e:
            print(f"Error during enhanced idle connections cleanup: {e}")
            return False

    def get_pool_status(self):
        """커넥션 풀 상태 조회"""
        try:
            if not self.use_pool or not self.connection_pool:
                return {"type": "single_connection", "active": self.is_connected}
            
            # 풀 상태 정보 (MySQL Connector/Python의 풀 정보는 제한적)
            return {
                "type": "connection_pool", 
                "pool_size": self.pool_size,
                "active": self.is_connected,
                "temp_connections": len(self._temp_connections)
            }
        except Exception as e:
            return {"type": "unknown", "error": str(e)}

    def get_db_type(self):
        """현재 사용중인 DB 타입 반환"""
        return 'mysql' if self.is_connected else 'sqlite'
    
    # MySQLConnector 클래스에 추가할 메소드들

    def soft_cleanup(self):
        """부드러운 정리 - 연결은 유지하고 리소스만 정리"""
        try:
            print("🔧 Performing MySQL soft cleanup...")
            
            # 임시 연결들 정리
            with self._connection_lock:
                for temp_conn in self._temp_connections[:]:
                    try:
                        if hasattr(temp_conn, 'is_connected') and temp_conn.is_connected():
                            if hasattr(temp_conn, 'in_transaction') and temp_conn.in_transaction:
                                temp_conn.rollback()
                            temp_conn.close()
                        self._temp_connections.remove(temp_conn)
                    except Exception as e:
                        try:
                            self._temp_connections.remove(temp_conn)
                        except:
                            pass
            
            # 커넥션 풀 최적화 (연결은 유지)
            if self.use_pool and self.connection_pool and self.is_connected:
                try:
                    # 간단한 연결 테스트로 끊어진 연결 정리
                    test_conn = self.connection_pool.get_connection()
                    if test_conn and test_conn.is_connected():
                        cursor = test_conn.cursor()
                        cursor.execute("SELECT 1")
                        cursor.close()
                        test_conn.close()  # 풀에 반환
                except Exception as e:
                    print(f"Warning: Pool optimization error: {e}")
            
            print("✅ MySQL soft cleanup completed")
            return True
                
        except Exception as e:
            print(f"Warning: MySQL soft cleanup error: {e}")
            return False

    def force_cleanup(self):
        """강제 정리 - 모든 연결 종료"""
        try:
            print("🔄 Performing MySQL force cleanup...")
            self.close()
            return True
        except Exception as e:
            print(f"Warning: MySQL force cleanup error: {e}")
            return False
    
    def force_cleanup_all_connections(self):
        """모든 MySQL 연결 강제 정리"""
        try:
            print("🔧 Force cleaning all MySQL connections...")
            
            # 1. 임시 연결들 강제 정리
            with self._connection_lock:
                for temp_conn in self._temp_connections[:]:
                    try:
                        if hasattr(temp_conn, 'is_connected') and temp_conn.is_connected():
                            temp_conn.disconnect()
                        self._temp_connections.remove(temp_conn)
                    except:
                        try:
                            self._temp_connections.remove(temp_conn)
                        except:
                            pass
            
            # 2. 커넥션 풀 강제 정리
            if self.connection_pool:
                try:
                    # 새로운 연결 생성 방지
                    pool_config = self.connection_pool._cnx_config
                    self.connection_pool = None
                    print("✅ Connection pool force closed")
                except Exception as e:
                    print(f"Warning: Pool force cleanup error: {e}")
            
            # 3. 단일 연결 강제 정리
            if self.single_connection:
                try:
                    if self.single_connection.is_connected():
                        self.single_connection.disconnect()
                    self.single_connection = None
                    print("✅ Single connection force closed")
                except Exception as e:
                    print(f"Warning: Single connection force cleanup error: {e}")
            
            self.is_connected = False
            
            # 4. 가비지 컬렉션
            import gc
            gc.collect()
            
            print("✅ All MySQL connections force cleaned")
            return True
            
        except Exception as e:
            print(f"Warning: Force cleanup error: {e}")
            return False

    def close(self):
        """연결 종료 - 메모리 누수 방지 강화"""
        try:
            print("🔄 Closing database connections...")
            
            # 임시 연결들 정리
            for temp_conn in self._temp_connections:
                try:
                    if temp_conn.is_connected():
                        temp_conn.close()
                except:
                    pass
            self._temp_connections.clear()
            
            if self.connection_pool:
                # 커넥션 풀 정리
                try:
                    # 풀의 모든 연결 강제 종료
                    pool_config = self.connection_pool._cnx_config
                    self.connection_pool = None
                    print("✅ Connection pool closed")
                except Exception as e:
                    print(f"Warning: Pool cleanup error: {e}")
            
            if self.single_connection and self.single_connection.is_connected():
                try:
                    self.single_connection.close()
                    print("✅ Single connection closed")
                except Exception as e:
                    print(f"Warning: Single connection cleanup error: {e}")
            
            if self.fallback_db:
                try:
                    self.fallback_db.close()
                    print("✅ SQLite connection closed")
                except Exception as e:
                    print(f"Warning: SQLite cleanup error: {e}")
                    
            self.is_connected = False
            print("✅ Database connections closed")
            
        except Exception as e:
            print(f"❌ Error closing connections: {e}")


# 사용하기 쉬운 헬퍼 함수들
class DatabaseManager:
    """데이터베이스 매니저 - 싱글톤 패턴"""
    
    _instance = None
    _lock = threading.Lock()
    
    def __new__(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        if not hasattr(self, 'initialized'):
            print("🔄 Initializing DatabaseManager...")
            self.connector = MySQLConnector(use_pool=True, pool_size=5)
            self.initialized = True
            print(f"✅ DatabaseManager initialized with {self.connector.get_db_type().upper()}")
    
    def get_connector(self):
        """커넥터 인스턴스 반환"""
        return self.connector
    
    def execute(self, query, params=None, fetch=False, fetchall=False):
        """쿼리 실행 래퍼"""
        return self.connector.execute_query(query, params, fetch, fetchall)
    
    def execute_many(self, query, data_list):
        """배치 실행 래퍼"""
        return self.connector.execute_many(query, data_list)


# 테스트 함수
def test_mysql_connection():
    """MySQL 연결 테스트"""
    print("=" * 70)
    print("🧪 MYSQL CONNECTION TEST")
    print("=" * 70)
    
    try:
        db_manager = DatabaseManager()
        connector = db_manager.get_connector()
        
        print(f"📊 Database type: {connector.get_db_type().upper()}")
        
        # 간단한 쿼리 테스트
        if connector.get_db_type() == 'sqlite':
            raise Exception("Currently connected to SQLite fallback, skipping MySQL test query.")
        else:
            result = db_manager.execute("SELECT 1 as test", fetch=True)
            
        print(f"✅ Test query result: {result}")
        
        connector.close()
        print("✅ Connection test completed successfully!")
        
    except Exception as e:
        print(f"❌ Connection test failed: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_mysql_connection()