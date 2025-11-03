const insert_if_log = require('./function/insert_if_log');

module.exports = (srv) => {
    srv.on('execute_monthly_batch', async (req) => {

        const db = await cds.connect.to('db');
        const { ver_info, job_name, procedure_name } = req.data;

        /**
         * 메인 트랜젝션
         */
        const tx = cds.tx();
        const oReturn = {};

        /**
         * 서비스 및 엔티티 설정
         */
        const interface_srv = await cds.connect.to('InterfaceService');
        const common_interface_item_view = db.entities('common').interface_item_view;
        const common_interface_log = db.entities('common').interface_log;
        const common_version = db.entities('common').version;

        try {
            /**
             * 인터페이스 마스터 정보 조회
             */
            let info_where = { use_yn: true, job_name: job_name };
            if (procedure_name) info_where["procedure_name"] = procedure_name;  // procedure_name 값이 있는 경우 해당 프로시져만 실행
            const if_info = await SELECT.distinct.from(common_interface_item_view)
                .columns('batch_title', 'source', 'table_name')
                .where(info_where);

            // 해당 job의 모든 프로시저를 병렬 실행 (또는 특정 프로시저만)
            const batch_results = await Promise.allSettled(
                if_info.map(batch => interface_srv['execute_batch_set']({ ver: ver_info.ver, source: batch.source, table_name: batch.table_name, auto_yn: true, batch: batch }))
            );

            if (batch_results.filter(o => o.status === 'rejected').length > 0) {
                // 에러메시지 정리
                throw new Error(batch_results.filter(o => o.status === 'rejected')[0].reason.message + ' ' + batch_results.filter(o => o.status === 'rejected')[0].reason?.response?.statusText);
            };

            oReturn.status = "ok";
            oReturn.message = "Interface Batch Success!";

            // 로그 추가
            try {
                tx.run(
                    UPDATE(common_interface_log).set({ current_yn: false })
                        .where({ ver: ver_info.ver, if_step: job_name, source: job_name, table_name: job_name })
                );
                await tx.commit();
            } catch (oError) {
                throw new Error(oError?.message);
            }


            insert_if_log(ver_info.ver, job_name, job_name, job_name, '', true, null, null);

            return oReturn;
        } catch (oError) {
            throw new Error(oError.message);
        }
    })
}