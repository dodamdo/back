const { tx } = require("@sap/cds");

module.exports = async (year, month) => {

    const db = await cds.connect.to('db');
    const tx = cds.tx();
    const common_version = db.entities('common').version;

    const now = new Date();
    const newYear = now.getFullYear().toString();
    const newMonth = String(now.getMonth() + 1).padStart(2, "0");
    const newVer = `P${newYear}${newMonth}01`;

    try {
        // 현재 버전테이블의 Tag 별 버전 조회
        // C (현재) P (마감진행중) N (현재월) Y (작년마감)
        const current_ver = await SELECT.one.from(common_version)
            .columns(["if_id", "ver", "tag", "year", "month", "auto_yn"])
            .where({ tag: { in: ['C', 'Y', 'P', 'N'] }, year: newYear, month: newMonth });

        // 현재월 버전정보가 없을 경우 Insert
        if (!current_ver) {
            await tx.run(INSERT([{
                ver: newVer, year: newYear, month: newMonth, tag: 'N', auto_yn: true
            }]).into(common_version));

            await tx.commit();
        }

        // 배치실행 연월조건에 해당하는 버전 조회
        // 연월 파라미터가 없을 시 현재 연월(tag N) 반환
        const ver_info = await SELECT.one.from(common_version)
            .columns(["if_id", "ver", "tag", "year", "month", "auto_yn"])
            .where({ tag: { in: ['C', 'Y', 'P', 'N'] }, year: (year || newYear), month: (month || newMonth) }); 
        // 해당하는 버전이 없을 경우 에러처리
        if (!ver_info) throw new Error('배치실행 가능한 연월조건이 아닙니다');

        // 요청조건의 버전값 리턴
        return ver_info;
    } catch (oError) {
        throw new Error(oError.message);
    }
}