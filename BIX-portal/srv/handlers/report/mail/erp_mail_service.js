const { executeHttpRequest } = require('@sap-cloud-sdk/http-client');

/**
 * ERP 메일 발송 서비스
 */
class ERPMailService {
    constructor() {
        // 환경별 요청 정보 설정
        this.requestInfo = process.env.NODE_ENV !== 'production'
            ? { url: 'http://localhost:5000' }
            : { destinationName: 'ERP_HTTP_DEST' };
            
        // 기본 설정
        this.config = {
            timeout: 30000
            /* Destination 정보를 사용
            auth: {
                username: "btp15",
                password: "SAPdustn11622@#"
            }
            */
        };
        
        // API 엔드포인트
        this.endpoints = {
            metadata: "/sap/opu/odata4/sap/zapi_send_mail_o4/srvd_a2x/sap/zapi_send_mail_o4/0001/$metadata",
            mail: "/sap/opu/odata4/sap/zapi_send_mail_o4/srvd_a2x/sap/zapi_send_mail_o4/0001/Mail"
        };
        
        console.log(`ERP 메일 서비스 초기화 완료 (${process.env.NODE_ENV || 'development'})`);
    }
    
    /**
     * Basic Auth 헤더 생성
     */
    getBasicAuth() {
        const { username, password } = this.config.auth;
        return Buffer.from(`${username}:${password}`).toString('base64');
    }
    
    /**
     * CSRF 토큰 획득
     */
    async getCsrfToken() {
        try {
            const response = await executeHttpRequest(this.requestInfo, {
                method: "GET",
                url: this.endpoints.metadata,
                headers: {
                    // Destination이 자동 처리
                    // "Authorization": `Basic ${this.getBasicAuth()}`,
                    "x-csrf-token": "fetch"
                },
                timeout: this.config.timeout
            });
            
            const csrfToken = response.headers['x-csrf-token'];
            const cookies = response.headers['set-cookie'];
            
            if (!csrfToken) {
                throw new Error("CSRF 토큰을 획득할 수 없습니다.");
            }
            
            console.log("CSRF 토큰 획득 완료");
            return { token: csrfToken, cookies };
        } catch (error) {
            console.error("CSRF 토큰 획득 실패:", error.message);
            throw error;
        }
    }
    
    /**
     * 메일 발송
     */
    async sendMail(payload, csrfData) {
        try {
            // 헤더 구성
            const headers = {
                "Content-Type": "application/json",
                "Accept": "application/json",
                // Destination이 자동 처리
                // "Authorization": `Basic ${this.getBasicAuth()}`,
                "x-csrf-token": csrfData.token
            };
            
            // 쿠키가 있으면 추가
            if (csrfData.cookies) {
                headers["Cookie"] = Array.isArray(csrfData.cookies) 
                    ? csrfData.cookies.join('; ') 
                    : csrfData.cookies;
            }
            
            const response = await executeHttpRequest(this.requestInfo, {
                method: "POST",
                url: this.endpoints.mail,
                headers: headers,
                data: payload,
                timeout: this.config.timeout,
                fetchCsrfToken: true
            });
            
            console.log(`ERP 메일 발송 완료 (상태: ${response.status})`);
            return response;
            
        } catch (error) {
            console.error("ERP 메일 발송 실패:", error.message);
            throw error;
        }
    }
    
    /**
     * CSRF 토큰 획득 + 메일 발송 (전체 프로세스)
     */
    async sendMailWithToken(payload) {
        const csrfData = await this.getCsrfToken();
        return await this.sendMail(payload, csrfData);
    }
}

module.exports = ERPMailService;