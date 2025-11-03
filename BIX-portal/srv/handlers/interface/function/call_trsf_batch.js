/**
 * TRSF IS인터페이스 API 호출 or ERP I/F API 호출 + I/F RCV 프로시저 실행 공통함수
 */
module.exports = async function (TRSF_PARAM, oInfo) {

    const tx_trsf = cds.tx();

    await tx_trsf.run(`CALL ${TRSF_PARAM.procedure_name}( VER => '${oInfo.ver_no}', O_RESULT => ? )`)
        .then(res => {
            if (res.O_RESULT.find(o => o.RESULT_CODE === 'NG')) {
                throw new Error(res.O_RESULT.find(o => o.RESULT_CODE === 'NG'));
            }
        })
        .catch(err => {
            throw new Error(err);
        });

    await tx_trsf.commit();
}