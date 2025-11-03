const { func } = require('@sap/cds/lib/ql/cds-ql');

module.exports = async (ver, step, source, table, procedure_name, success, log, err_cd) => {

    const db = await cds.connect.to('db');
    const tx_main = cds.tx();
    const common_interface_log = db.entities('common').interface_log;

    await tx_main.run(INSERT([{
        ver: ver,
        uuid: func('SYSUUID')[0],
        CREATEDAT: new Date(),
        if_step: step,
        source: source,
        procedure_name: procedure_name,
        table_name: table,
        success_yn: success,
        current_yn: true,
        log: log ? log : null,
        err_cd: err_cd ? err_cd : null
    }]).into(common_interface_log));

    await tx_main.commit();
}