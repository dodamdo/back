/**
 * 로그인한 사용자에게 허용되는 조직을 배열로 받음
 */
module.exports = async function (req) {
    let available_org_list = [];

    // 파라미터
    const { isTree, minLevel, maxLevel } = req.data;

    const userInfo = req.user;

    if (userInfo.is("bix-portal-system-admin") || userInfo.is("bix-portal-manage")) {
        // tag 'P' 도 허용해야 함
        available_org_list = await SELECT.from('common_org_full_level_view').where({ org_tag: 'C' }).orderBy("org_order");
    }
    else if (userInfo.is("bix-portal-company-viewer")) {
        available_org_list = await SELECT.from('common_org_full_level_view').where({ org_tag: 'C' }).orderBy("org_order");
    } else {
        // [자신이 속한 조직에 대한 조회 권한]
        // IAS > XSUAA JWT 전달받은 사원번호 조회
        const emp_no = req.user.attr?.emp_no[0];
        // const emp_no = '01164'   // 테스트용 코드

        // 사원번호 없을 시 권한없음
        if (!emp_no) return req.reject(403, 'No Auth');

        // 유저가 할당된 조직정보 조회 - common_org_accessible_emp_view
        const user_org = await SELECT.from('common_org_accessible_emp_view').where({ 'emp_no': emp_no });

        // 매핑정보 없을 시 권한없음
        if (!user_org?.length) req.reject(403, 'No Auth');
        const accessible_org_id = user_org.map(org => org.ORG_ID);

        const where = {
            org_tag: 'C',
            and: {
                lv1_id: { in: accessible_org_id },
                or: {
                    lv2_id: { in: accessible_org_id },
                    or: {
                        lv3_id: { in: accessible_org_id },
                        or: {
                            div_id: { in: accessible_org_id },
                            or: {
                                hdqt_id: { in: accessible_org_id },
                                or: {
                                    team_id: { in: accessible_org_id },
                                }
                            }
                        }
                    }
                }
            },
        };

        // 사용자가 접근할 수 있는 모든 조직 목록
        available_org_list = await SELECT.from('common_org_full_level_view').where(where).orderBy("org_order");
    }

    // 필드 전부 소문자로 변경
    available_org_list = available_org_list.map(oData => {
        let object = {};
        for (let sKey in oData) {
            object[`${sKey.toLowerCase()}`] = oData[sKey];
        }

        return object;
    })

    // org_id 없는 데이터 제거
    available_org_list = available_org_list.filter(oData => !!oData.org_id);

    // 조직 레벨 코드 관리
    const org_level_code_header = await SELECT.one.from('common_code_header').where({ category: 'org_level' });
    const org_level_code_item = await SELECT.from('common_code_item').where({ header_ID: org_level_code_header.ID }).orderBy("sort_order");

    // 최소 레벨에 따른 데이터 필터링
    if (minLevel) {
        const iMinLevel = org_level_code_item.find(item => item.VALUE === minLevel)?.SORT_ORDER;
        const aOrgLevel = org_level_code_item.filter(item => item.SORT_ORDER <= iMinLevel).map(item => item.VALUE);
        available_org_list = available_org_list.filter(oData => aOrgLevel.includes(oData.org_level));
    }

    // 최대 레벨에 따른 데이터 필터링
    if (maxLevel) {
        const iMaxLevel = org_level_code_item.find(item => item.VALUE === maxLevel)?.SORT_ORDER;
        const aOrgLevel = org_level_code_item.filter(item => item.SORT_ORDER >= iMaxLevel).map(item => item.VALUE);
        available_org_list = available_org_list.filter(oData => aOrgLevel.includes(oData.org_level));
    }

    return available_org_list;
}



/**
 * *****************************************************************
 */


// module.exports = async function (req) {
//     let available_org_list = [];

//     const userInfo = req.user;
//     if (userInfo.is("bix-portal-company-viewer") || userInfo.is("bix-portal-system-admin") || userInfo.is("bix-portal-manage")) {
//         available_org_list = await SELECT.from('common_org_full_level_view').where({ org_tag: 'C'}).orderBy("org_order");
//     } else {
//         // [자신이 속한 조직에 대한 조회 권한]
//         // IAS > XSUAA JWT 전달받은 사원번호 조회
//         /** !!!테스트사번!!! */
//          const emp_no = '01178'

//         // 사원번호 없을 시 권한없음
//         if (!emp_no) return req.reject(403, 'No Auth');

//         // 유저가 할당된 조직정보 조회 - COMMON_ORG_MAP
//         const user_org = await SELECT.from('common_org_accessible_emp_view').where({ 'emp_no': emp_no });

//         // 매핑정보 없을 시 권한없음
//         if (!user_org?.length) req.reject(403, 'No Auth');
//         const accessible_org_id = user_org.map(org => org.ORG_ID);

//         const where = {
//             org_tag: 'C',
//             lv1_id: {in: accessible_org_id},
//             or: {
//                 lv2_id: {in: accessible_org_id},
//                 or: {
//                     lv3_id: {in: accessible_org_id},
//                     or: {
//                         div_id: {in: accessible_org_id},
//                         or: {
//                             hdqt_id: {in: accessible_org_id},
//                             or: {
//                                 team_id: {in: accessible_org_id},
//                             }
//                         }
//                     }
//                 }
//             },
//         };

//         // 사용자가 접근할 수 있는 모든 조직 목록
//         available_org_list = await SELECT.from('common_org_full_level_view').where(where).orderBy("org_order");
//     }

//     // 필드 전부 소문자로 변경
//     available_org_list = available_org_list.map(oData => {
//         let object = {};
//         for (let sKey in oData) {
//             object[`${sKey.toLowerCase()}`] = oData[sKey];
//         }

//         return object;
//     })

//     // org_id 없는 데이터 제거
//     available_org_list = available_org_list.filter(oData => !!oData.org_id);

//     // level에 따른 데이터 필터링
//     const sLevel = req.data.level;
//     if (sLevel === "team") {    // 팀까지 보여줄 때

//     } else {    // hdqt (팀 단위 제거)
//         available_org_list = available_org_list.filter(oData => !oData.team_id);
//     }

//     return available_org_list;
// }