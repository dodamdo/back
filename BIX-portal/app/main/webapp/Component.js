// const sPortalName = "bix";
// sap.ui.loader.config({ paths: { [sPortalName]: "../" } });

sap.ui.define([
    "sap/ui/core/UIComponent",
    "bix/main/model/models",
    "sap/ui/core/ControlBehavior",
    "sap/ui/core/AnimationMode",
    "sap/base/i18n/Localization",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/odata/v4/ODataModel",
    "sap/m/MessageBox",
    "sap/ui/core/library"
    // "bix/common/library/control/Modules",
], (UIComponent, models, ControlBehavior, AnimationMode, Localization, JSONModel, ODataModel, MessageBox, library
    // ,Modules
) => {
    "use strict";

    const sPortalName = "bix";

    return UIComponent.extend("bix.main.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        /**
         * 사용자의 권한에 할당된 메뉴 목록
         */
        _aMenuData: [],

        init: function () {

            // ChartJS 폰트 / 색상 기본값 설정
            Chart.defaults.font.family = '"Montserrat", "Noto Sans KR", sans-serif';
            Chart.defaults.color = "#333";

            // 메뉴관리 JSONModel
            this.oMenu = new JSONModel();
            this.setModel(this.oMenu, "main_menuModel");
            // icontab 메뉴 select Model
            this.setModel(new JSONModel({ selectedTab: "default" }), "tabState");

            // 유저정보 JSONModel
            this.oUser = new JSONModel();
            this.setModel(this.oUser, "main_userModel");

            this.oCompTargetInfo = {};
            this.setModel(new JSONModel(this.oCompTargetInfo), "main_subCompTargetInfo");
            const oBundle = this.getModel("i18n").getResourceBundle();
            
            // 실행환경 정보
            this.setModel(new JSONModel({
                text: '',
                state: library.IndicationColor.Indication05,
                visible: false
            }), "main_envModel");

            sap.ui.loader.config({ paths: { [sPortalName]: "../" } });

            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            this.getMenuInfo();
            this.getUserInfo();

            //마감관련 setting
            this.getEndInfo();

            // set the device model
            this.setModel(models.createDeviceModel(), "device");

            // enable routing
            this.getRouter().initialize();

            this.getRouter().attachBypassed((oEvent) => {
                MessageBox.error("[권한부족]/[잘못된 경로 입력] 등 비정상적인 접근이거나 \n[서비스 장애] 입니다. \n정상적인 접근에도 상황이 반복될 경우 관리자 문의바랍니다.", {
                    actions: ["메인으로 이동"],
                    emphasizedAction: "메인으로 이동",
                    onClose: (sAction) => {
                        window.location.replace('/');
                    }
                })
            });

            // 라우터 경로 변경시 브라우저 타이틀 변경처리
            this.getRouter().attachTitleChanged((oEvent) => {
                let sTitle = oEvent.getParameter("title");

                document.title = 'BIX Portal' + ' - ' + sTitle; // oBundle.getText("p_t_portal")
                if (window.location.host.includes("-qa-")) document.title = "[QA] " + document.title;
                // 개발배포환경 시
                if (!window.location.host.includes("-qa-") && (window.location.host.includes("-dev") || window.location.host.includes("dev-"))){
                    this.getModel("main_envModel").setProperty("/text", " DEV (배포) ");
                    this.getModel("main_envModel").setProperty("/visible", true);
                    this.getModel("main_envModel").setProperty("/state", library.IndicationColor.Indication05);
                    document.title = "[DEV] " + document.title;
                }
                // 로컬 실행시
                if (window.location.host.includes("port500")){
                    this.getModel("main_envModel").setProperty("/text", " DEV (로컬) ");
                    this.getModel("main_envModel").setProperty("/visible", true);
                    this.getModel("main_envModel").setProperty("/state", library.IndicationColor.Indication15);
                    document.title = "[LOCAL] " + document.title;
                }
            });

            // UI5 애니메이션 동작 - 최소화
            ControlBehavior.setAnimationMode(AnimationMode.minimal);

            // i18n 한국어 설정
            Localization.setLanguage("ko");

        },
        /**
         * 마감진행여부를 따지기 위한 조회
         */
        getEndInfo(){
            const sUrl = "/odata/v4/cm/Version?$filter=tag eq 'C' or tag eq 'P'"
            const oSetting = {
                type: "get",
                async: false,
                url: sUrl,
            };
            new Promise((res)=>{
                $.ajax(oSetting)
                    .done((result, test, req)=>{
                        let aResult = result.value;
                        let oVerP = aResult.find(oResult=>oResult.tag === 'P')
                        let oVerC = aResult.find(oResult=>oResult.tag === 'C')
                        //P버전이 존재하면
                        if(!!oVerP){
                            //P버전이 C버전보다 1개월 이후일때
                            if(new Date(oVerP.year, oVerP.month)?.getTime() === new Date(oVerC.year, Number(oVerC.month) + 1).getTime()){
                                this.setModel(new JSONModel({
                                    text: `${oVerP.month}월 마감 진행중입니다`,
                                    // text: `00월 마감 진행중입니다`,
                                    state: library.IndicationColor.Indication11,
                                    visible: true
                                }), "main_endModel");
                            }
                        }
                        
                    })
            })
        },

        /**
         * 유저의 접근가능한 조직정보 조회 API 요청
         * @returns 유저정보 객체
         */
        getUserInfo() {

            const sUrl = "/odata/v4/cm/get_user_org_info"
            const oSetting = {
                type: "get",
                async: false,
                url: sUrl,
            };
            return new Promise((res) => {
                $.ajax(oSetting)
                    .done((result, test, req) => {
                        this.oUser.setData(result);
                    })
                    .fail(function (xhr) {
                        res(xhr);
                    })
            });
        },

        /**
         * 유저의 접근가능한 조직정보 조회 API 요청
         * @returns 유저정보 객체
         */
        getMenuInfo() {

            const sUrl = "/odata/v4/cm/Menus?$filter=use_yn eq true and delete_yn ne true"
            const oSetting = {
                type: "get",
                async: false,
                url: sUrl,
            };

            //권한에 따라 데이터 들어오는 필터를 위해서, hierachy 구조가 아니라 리스트 구조로 받아 hierachy로 생성
            new Promise((res) => {
                $.ajax(oSetting)
                    .done((result, test, req) => {
                        this._aMenuData = result.value
                        let aFlat = {};
                        // flat => hierachy
                        for (const oRow of this._aMenuData) {
                            if (oRow) {
                                let sKey = oRow["ID"]; // id 컬럼으로 key 형성
                                aFlat[sKey] = oRow; // key 와 데이터 매핑
                                aFlat[sKey].Child = []; // key 해당객체에 자식 객체 밀어넣을 속성 생성
                            }
                        }
                        // parent - child 관계 형성
                        for (let i in aFlat) {
                            let sParentkey = Object(aFlat[i])["Parent_ID"] //자식 객체의 parent 값으로 부모키 설정
                            if (aFlat[sParentkey]) { // 부모키 해당하는 객체가 있을경우(최상위 객체 제외)
                                aFlat[sParentkey].Child.push(aFlat[i]); // 부모 객체의 자식 속성에 자식 객체 밀어넣기 
                            }
                        }
                        // 최상위 부모값 찾기
                        let aRoot = [];
                        for (let i in aFlat) {
                            let sParentkey = Object(aFlat[i])["Parent_ID"];
                            if (!aFlat[sParentkey]) { // 부모값이 없는 최상위 값
                                aRoot.push(aFlat[i]); // aRoot에 밀어넣기
                            }
                        }
                        let aTree = aRoot;

                        // sort_order 순서로 정렬
                        aTree = aTree.sort((a, b) => a.sort_order - b.sort_order);
                        // Child 관련하여, sort_order 및 sideNavigation용으로 컬럼 생성 

                        aTree.forEach((oMenu) => {
                            oMenu["expanded"] = true
                            oMenu.Child = oMenu.Child.sort((a, b) => a.sort_order - b.sort_order)
                        })
                        // 2레벨에는 권한이 있으나 1레벨 권한이 없는 상태에서 2레벨 비노출
                        aTree = aTree.filter((oParent) => oParent.Parent_ID === null);

                        this.oMenu.setData(aTree);
                        this._setRoutingConfig(aTree);

                    })
                    .fail(function (xhr) {
                        res(xhr);
                    })
            }
            );
        },

        /**
         * 유저가 접근 가능한 화면에 대한 메뉴정보를 조회하여
         * UI5 메뉴 라우팅 정보 설정
         * @param {*} oMenuData 
         */
        _setRoutingConfig(oMenuData) {
            this.aMenuFlatten = [];
            if (Array.isArray(oMenuData)) {
                for (const oMenu of oMenuData) {
                    // 1레벨이 화면인 경우
                    if (oMenu.isApp !== 'none') {
                        this._setManifestInfo(oMenu);
                    }
                    // 1레벨=폴더 / 2레벨이 화면인 경우
                    for (const oChildMenu of oMenu.Child) {
                        this._setManifestInfo(oChildMenu);
                    }
                }

                // 대시보드 권한이 없을 때, 해시가 빈 문자열인 Route 수동 생성 (권한 부족 메시지박스 방지)
                const isDashboardExist = this._aMenuData.find(oData => oData.code === "dashboard");
                if (!isDashboardExist) {
                    let oRouter = this.getRouter();
                    oRouter.addRoute({
                        name: "empty",
                        pattern: "", // 대시보드일 때는 패턴 빈 문자열
                        target: [],
                    });
                }
            }
        },

        /**
         * 유저가 접근 가능한 화면에 대한 메뉴정보를 조회하여
         * BIX 의 상세 화면 Routing 정보(manifest > sap.ui5 > routing)를 main 앱의 manifest 정보에 업데이트
         * @param {*} oMenu 
         */
        _setManifestInfo(oMenu) {
            let oComponentUsages = this.getManifest()["sap.ui5"].componentUsages;

            let oRouter = this.getRouter();
            const sAppName = oMenu.category + "." + oMenu.code,
                sNestedCompName = sPortalName + "." + sAppName,
                sRouteName = "Route." + sAppName,
                sTargetName = "Target." + sAppName;

            // manifest.json > sap.app > componentUsages 세팅
            oComponentUsages[sNestedCompName] = { "name": sNestedCompName };

            if (oMenu.init_yn === true) {
                sap.ui.core.Component.load({
                    name: sNestedCompName,
                    manifest: true
                })
            }

            if (oMenu.isApp === "sub") {
                // subMenu componentTargetInfo 세팅
                if (!this.oCompTargetInfo[oMenu.code]) {
                    this.oCompTargetInfo[oMenu.code] = {};
                }
                this.oCompTargetInfo[oMenu.code][oMenu.route] = {
                    [sTargetName]: {
                        route: oMenu.route
                        // ,parameters: {}
                    }
                }
            } else if (oMenu.isApp === "main" && oMenu.category && oMenu.code) {
                // manifest.json > sap.app > routing > [routes] & targets 세팅
                if (!oRouter.getRoute(sRouteName)) {
                    oRouter.addRoute({
                        name: sRouteName,
                        pattern: (oMenu.code === "dashboard") ? "" : oMenu.category + "/" + oMenu.code, // 대시보드일 때는 패턴 빈 문자열
                        target: [
                            {
                                "name": sTargetName,
                                "prefix": "#",
                                "propagateTitle": true
                            },
                        ]
                    });

                    // manifest.json > sap.app > routing > routes & [targets] 세팅
                    oRouter.getTargets().addTarget(sTargetName,
                        {
                            "type": "Component",
                            "usage": sNestedCompName,
                            "title": oMenu.name,
                            "id": sNestedCompName,
                            "controlAggregation": "midColumnPages",
                            "containerOptions": {
                                "propagateModel": true
                            }
                        }
                    );
                }
            }
        }
    });
});