import { apiClient } from '../../client';
import type { 
  PlatformAccountRequest
} from '../../../types/auth';

// 채널 연결 API
 export const connectChannel = (platform: string): Promise<any> => {
    return new Promise((resolve, reject) => {
      const connectUrl = import.meta.env.VITE_CHANNEL_CONNECT_URL;
      
      const popup = window.open(
        `${connectUrl}/${platform}`,
        'oauth',
        'width=500,height=600'                                                                                                                                                                                                        
      );

      if (!popup) {
        reject(new Error('팝업 창을 열 수 없습니다. 팝업 차단을 해제해주세요.'));
        return;
      }

      // 메시지 수신 대기                                                                                                                                                                                                             
      const messageHandler = (event: MessageEvent) => {
        // 보안을 위해 origin 체크 (선택적)                                                                                                                                                                                           
        // if (event.origin !== 'http://localhost:8080') return;                                                                                                                                                                      

        if (event.data.type === 'OAUTH_SUCCESS') {
          console.log('계정 연결 성공:', event.data.data);
          const data = event.data.data;
          console.log('받은 데이터:', data);

          // 이벤트 리스너 정리                                                                                                                                                                                                       
          window.removeEventListener('message', messageHandler);
          resolve(data);
        } else if (event.data.type === 'OAUTH_ERROR') {
          window.removeEventListener('message', messageHandler);
          reject(new Error(event.data.message || '계정 연결에 실패했습니다.'));
        }
      };

      window.addEventListener('message', messageHandler);

      // 팝업이 닫혔는지 주기적으로 확인                                                                                                                                                                                              
      const checkClosed = setInterval(() => {
        if (popup.closed) {
          clearInterval(checkClosed);
          window.removeEventListener('message', messageHandler);
          reject(new Error('사용자가 팝업을 닫았습니다.'));
        }
      }, 1000);
    });
  };


// 플랫폼 계정 등록 API
export const registerPlatformAccounts = async (accounts: PlatformAccountRequest[]) => {
  const response = await apiClient.post('/platformAccount', accounts);
  return response;
};

// 플랫폼 계정 해제 API
export const deletePlatformAccount = async (accountId: number) => {
  const response = await apiClient.delete(`/platformAccount/${accountId}`);
  return response;
};