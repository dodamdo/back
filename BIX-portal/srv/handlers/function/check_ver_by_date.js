/**
 * 연, 월 파라미터로 ver 및 tag 정보를 req.data로 반환
 */
module.exports = async function (req) {
    const userInfo = req.user;
    
    /**
     * ===== 추가 요건 ======
     * 1. COMMON_VERSION TAG in ('C', 'P') 조회
     * 2. req.data.year / req.data.month 값과 COMMON_VERSION (TAG='C') 의 year,month 비교
     *      조건1 req.data.year + 1 = COMMON_VERSION (TAG='C') year 작년12월 조회시 
     *          return 12
     *      조건2 [req.data.year/month] <= [COMMON_VERSION (TAG='C') year/month]
     *          일 때 펑션 return 값 COMMON_VERSION (TAG='C') month
     *      조건3 (관리자 or 매니저 권한) && [req.data.year/month] === [COMMON_VERSION (TAG='P') year/month]
     *          일 때 펑션 return 값 COMMON_VERSION (TAG='P') month
     *      그 외 에러처리
     */
    if (req?.data?.year && req?.data?.month) {
        if (req.data?.year == (new Date().getFullYear() - 1)) { // 작년일 때
            // tag가 O, Y가 아닌 데이터
            const version = await SELECT.one.from('common_version').columns(['ver', 'tag']).where({ tag: 'Y' });

            req.data.tag = 'C';  // tag를 C로 설정
            // req.data.tag = version["TAG"];  // tag를 Y로 설정
            req.data.ver = version["VER"];
            req.data.version_month = req.data.month;
        } else {
            // tag가 O, Y가 아닌 데이터
            const version = await SELECT.from('common_version').columns(['ver', 'year', 'month', 'tag'])
                .where({ tag: { "in": ["C", "P"] } });

            // 파라미터 연월의 버전이 P가 아닌 경우 C로 설정
            const verP = version.find(oData => oData.YEAR == req.data.year && oData.MONTH == req.data.month && oData.TAG === "P");
            const verC = version.find(oData => oData.TAG === "C");

            req.data.tag = verP ? verP["TAG"] : verC["TAG"];
            req.data.ver = verP ? verP["VER"] : verC["VER"];
            req.data.version_month = verP ? verP["MONTH"] : verC["MONTH"];
        }
    }

    // 사용자가 보유한 권한 검사 로직
    if (userInfo.is("bix-portal-company-viewer")) {
        // bix-portal-company-viewer 권한만 있을 때는 P 버전 불허
        if (userInfo.is("bix-portal-company-viewer") && !userInfo.is("bix-portal-system-admin") && !userInfo.is("bix-portal-manage")) {
            if (req.data.tag === 'P') req.reject(403, 'No Auth');
        } else {
            // [전사 조회 권한] 은 통과
        }
    } else if (userInfo.is("bix-portal-display")) {
        if (req.data.tag === 'P') req.reject(403, 'No Auth');
    }
};