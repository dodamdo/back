const get_available_org_list = require('../function/get_available_org_list');

/**
 * 로그인한 사용자가 접근 가능한 조직의 목록을 반환
 * @param {Boolean} isTree 트리 형태로 반환할지 여부
 * @returns 
 */
module.exports = (srv) => {
    srv.on('get_available_org_list', async (req) => {
        try {
            // 조직 파라미터
            const { isTree, minLevel, maxLevel } = req.data;

            let available_org_list = await get_available_org_list(req);
            available_org_list.forEach(oItem => {
                let bDrillState = !!available_org_list.find(oData => oData.org_parent === oItem.org_id);
                oItem["drill_state"] = bDrillState ? "expanded" : "leaf";

                let fnLevel = function (oOrg, level) {
                    let oParent = available_org_list.find(oData => oData.org_id === oOrg.org_parent);
                    if (!oParent) {
                        oItem["hierarchy_level"] = (level || 0);
                    } else {
                        fnLevel(oParent, (level || 0) + 1)
                    }
                }
                fnLevel(oItem);
            })

            // return available_org_list;

            // isTree가 true일 때 tree 구조로 반환
            if (isTree) {
                let aTree = [];
                let oLookup = [];
                available_org_list.forEach(oItem => {
                    oLookup[oItem.org_id] = { ...oItem, children: [] };
                });

                available_org_list.forEach(oItem => {
                    if (oItem.org_parent !== null && oLookup[oItem.org_parent]) {   // 상위 노드가 있을 때
                        oLookup[oItem.org_parent].children.push(oLookup[oItem.org_id]);
                    } else {
                        aTree.push(oLookup[oItem.org_id]);
                    };
                });

                // 재귀적으로 정렬하는 함수
                function sortTree(aItems, level) {
                    // sort_order 기준 오름차순
                    aItems.sort((a, b) => a.sort_order - b.sort_order);

                    aItems.forEach(oItem => {
                        // drill_state 및 hierarchy_level 설정
                        oItem["drill_state"] = (oItem.children.length > 0) ? "expanded" : "leaf";
                        oItem["hierarchy_level"] = level || 0;

                        if (oItem.children.length > 0) {
                            sortTree(oItem.children, oItem["hierarchy_level"] + 1);
                        }
                    });
                };

                // 최상위 노드부터 정렬 (최상위 노드가 여러 개일 수 있음)
                aTree.forEach(oTree => sortTree([oTree]));

                return aTree;
            } else {
                return available_org_list;
            }
        } catch (error) {
            console.error(error);
            return { code: error.code, message: error.message, isError: true }
        }
    })
}