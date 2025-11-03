module.exports = (srv) => {
    srv.on('execute_account_closing_cancel', async (req) => {

        const db = await cds.connect.to('db');
        /**
         * 버전코드 처리 트랜젝션
         */
        const common_version = db.entities('common').version;

        const now = new Date();
        const now_kr = new Date(now.toLocaleString("en-US", {
            timeZone: "Asia/Seoul",
        }));

        /**
         * 마감월 기준 (호출시점의 전월, 1월 호출 시 작년 12월 호출)
         */
        const dLast1Month = new Date(now_kr.getFullYear(), now_kr.getMonth() - 1);    // 호출 시점 1달 전
        const dLast2Month = new Date(now_kr.getFullYear(), now_kr.getMonth() - 2);    // 호출 시점 2달 전

        // 1, 2달 전의 연월
        const sLast1Year = String(dLast1Month.getFullYear());
        const sLast1Month = String(dLast1Month.getMonth() + 1).padStart(2, "0");
        const sLast2Year = String(dLast2Month.getFullYear());
        const sLast2Month = String(dLast2Month.getMonth() + 1).padStart(2, "0");

        const oReturn = {
            code: "",
            message: ""
        }

        let ver_no;

        try {
            // [step-1 버전코드 생성]
            // 버전정보 조회
            const ver_info = await SELECT.from(common_version)
                .where({ year: sLast1Year, month: sLast1Month, tag: 'C', or: { year: sLast2Year, month: sLast2Month, tag: 'O' } })
                .orderBy('ver desc');

            if (ver_info.length !== 2) throw new Error("버전 정보가 올바르지 않습니다 시스템관리자 확인 필요");

            // [step-2 버전TAG 변경]
            // [구현] 조회한 버전 2개 값에 대해
            const tx_ver = cds.tx();
            const oVerC = ver_info.find(oData => oData.tag === "C");
            const oVerO = ver_info.find(oData => oData.tag === "O");
            await tx_ver.run(UPDATE(common_version).set({ tag: 'P' }).where({ ver: oVerC.ver, tag: oVerC.tag }));   // C(Current) -> P(Pending)
            await tx_ver.run(UPDATE(common_version).set({ tag: 'C' }).where({ ver: oVerO.ver, tag: oVerO.tag }));   // O(Old)  -> C(Current)

            // 버전 저장
            await tx_ver.commit();

            // 배치 실행 성공 시
            oReturn.status = "ok";
            oReturn.message = `${oVerC.ver} : 마감 확정 취소처리 완료`;

            return oReturn;
        } catch (oError) {
            oReturn.status = "error";
            oReturn.message = oError.message;

            return oReturn;
        }
    })
}