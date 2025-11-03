sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/m/MessageToast",
  "sap/m/MessageBox",
  "sap/ui/model/json/JSONModel",
  "sap/ui/core/Fragment",
  "sap/m/Popover",
  "sap/m/Button",
  "sap/m/library",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator",
  "sap/ui/core/EventBus",
  "bix/common/library/control/Modules",
  "sap/f/library",
  "bix/main/util/SessionTimeoutHandler",
  "sap/ui/model/odata/v4/ODataModel",
  "sap/ui/model/Sorter",
  "sap/m/Panel",
  "sap/ui/core/HTML",
  "sap/m/HBox",
  "sap/m/Link",
  "sap/ui/core/format/DateFormat",
  "sap/m/Title",
  "sap/m/Text"
], (Controller, MessageToast, MessageBox, JSONModel, Fragment,
  Popover, Button, library, Filter, FilterOperator, EventBus,
  Modules, fioriLibrary, SessionTimeoutHandler, ODataModel, Sorter, Panel, HTML, HBox, Link, DateFormat, Title, Text) => {
  "use strict";
  let LayoutType = fioriLibrary.LayoutType;
  let ButtonType = library.ButtonType,
    PlacementType = library.PlacementType,
    URLHelper = library.URLHelper;

  return Controller.extend("bix.main.controller.App", {
    /**
     * 이벤트버스 인스턴스를
     * 컨트롤러 내 다른 메소드에서 공동으로 접근하기 위한 전역 속성값 선언
     */
    _oEventBus: EventBus.getInstance(),


    /**
     * UI5 Controller 라이프사이클 메소드
     * 앱 호출시 최초 1회 제일 먼저 실행되는 메소드
     */
    onInit() {

      // 메인화면 초기 로드시 세션타이머 모듈 실행
      SessionTimeoutHandler.init(this);

      this.oRouter = this.getOwnerComponent().getRouter();

      this.oFCL = this.byId("fcl");
      this.getView().setModel(new JSONModel({
        sideVisible: false
      }), "menuStr")
      Modules.init(this.getOwnerComponent().getModel("main_menuModel"))
      this.getView().setModel(new JSONModel({
        layout: LayoutType.MidColumnFullScreen
      }), "mainControl");

      this.getOwnerComponent().getRouter().attachRouteMatched(this._setTopIconBarSelection, this)
      this._oEventBus.subscribe("mainApp", "topIcon", this._setTopIconBarSelection, this);
      // this._oEventBus.subscribe("mainApp", "busy", this._setBusyControl, this);  // 전역 setBusy 처리용 이벤트버스 (미사용)

      // 대시보드 권한이 없을 때 실적 PL로 이동
      if (!this.getOwnerComponent().getRouter().getRoute("Route.common.dashboard")) {
        this.getOwnerComponent().getRouter().navTo("Route.pl.overview");
      }

      this._oEventBus.subscribe("mainApp", "all", this._menuRoute, this);
      // ui 모델 설정
      this._setInquiryPopupUiModel();
    },

    /**
     * 현재 화면에 떠있는 앱에 맞추어 상단 툴바 메뉴 이동 메소드
     */
    _setTopIconBarSelection: function (sChannel, sEvent, oData) {

      const oTopIconBar = this.byId("iconTab");
      let sPath = window.location.hash.split('/');
      let menuId = '';

      let sKey = oData && oData.key ? oData.key : null;

      if (sKey) {
        menuId = this.getOwnerComponent().getModel("main_menuModel")?.getData()?.find(o => o.category === sPath[1] && o.code === sPath[2].replace('&', '') && o.page_path === sKey)?.ID;
      } else if (sPath.length > 4 && (sPath[4] === 'plan' || sPath[4] === 'actual')) {
        menuId = this.getOwnerComponent().getModel("main_menuModel")?.getData()?.find(o => o.category === sPath[1] && o.code === sPath[2].replace('&', '') && o.page_path === sPath[4])?.ID;
      } else if (sPath.length > 2) {
        menuId = this.getOwnerComponent().getModel("main_menuModel")?.getData()?.find(o => o.Child?.find(o => o.category === sPath[1] && o.code === sPath[2].replace('&', '')))?.ID;
      }

      if (menuId) {
        oTopIconBar.setSelectedKey(menuId);
      }
      else {
        oTopIconBar.setSelectedKey(null);
      };

    },

    /**
     * 전역 로딩 처리 (미사용)
     */
    _setBusyControl(sChannel, sEvent, oData) {
      if (oData.loaded) {
        this.oFCL.setBusy(false);
      }
    },

    /**
     * 로그아웃 처리
     */
    doLogout() {
      Modules.messageBoxConfirm("information", "로그아웃하시겠습니까?", "로그아웃").then((bCheck) => {
        if (bCheck) {
          window.location.replace('/logout');
        }
      })
    },

    /**
     * UI5 Controller 라이프사이클 메소드
     * 앱 랜더링 완료 이후 실행
     */
    onBeforeRendering() {


      const oMenuModel = this.getOwnerComponent().getModel("main_menuModel").getProperty("/");
      //logo에 dashboard 주소 입력
      this.byId("logo").getCustomData()[0].setValue(oMenuModel[0].ID);

      // 사이드 메뉴 구성 
      // 네비게이션 아이템 / 네비게이션 그룹이 1레벨에 혼재되어 있어 리스트 바인딩 불가 > 조건에 맞게 하위 아이템 직접 추가처리
      const oNavList = this.byId("navList");

      let index = 0;
      if (Object.keys(oMenuModel).length === 0) return;
      for (const topMenu of oMenuModel) {
        if (topMenu.isApp === 'none' && topMenu.use_yn) {
          oNavList.addItem(
            new sap.tnt.NavigationListGroup({
              hasExpander: true,
              text: {
                path: `main_menuModel>/${index}/name`
              },
              key: { path: `main_menuModel>/${index}/ID` },
              items: {
                path: `main_menuModel>/${index}/Child`,
                filters: [
                  new Filter({
                    path: 'use_yn', operator: FilterOperator.EQ, value1: true
                  })
                ],
                template: new sap.tnt.NavigationListItem({
                  text: {
                    path: 'main_menuModel>name'
                  },
                  key: { path: 'main_menuModel>ID' },
                  select: ($event) => { this.onNavToApp($event); }
                })
              }
            })
          )
        } else if (topMenu.isApp === 'main' && topMenu.use_yn) {
          oNavList.addItem(
            new sap.tnt.NavigationListItem({
              text: {
                path: `main_menuModel>/${index}/name`
              },
              key: { path: `main_menuModel>/${index}/ID` },
              select: ($event) => { this.onNavToApp($event) }
            })
          )
        }
        index++;
      }
    },

    /**
     * UI5 Controller 라이프사이클 메소드
     * 앱 랜더링 작업 이전 실행
     */
    onAfterRendering() {

      /**
       * mouse over 이벤트
       * 상단 툴바 메뉴선택(대시보드 / PL / 시스템관리 ...)를 항상 현재화면과 맞추는 동작처리
       */
      const oIconHeader = this.byId("iconTab");
      const oDomRef = oIconHeader.getDomRef();
      if (!!this.getView().getModel("main_endModel")) {
        oIconHeader.addStyleClass("end")
      }


      oDomRef.addEventListener("mouseleave", () => {
        this._setTopIconBarSelection();
      });
    },

    /**
     * 홈버튼 클릭시 메인화면 이동
     * - 홈버튼 : 회사로고
     * - 메인화면 : 대시보드(권한자) / 실적PL (대시보드 권한X)
     */
    onPressHome() {
      this.oRouter.navTo("RouteHome", {}, { "bix.admin.menu": { route: "Detail" } })
      let sSelectedKey = this.getOwnerComponent().getModel("main_menuModel").getProperty("/")[0].ID;
      this.getOwnerComponent().getModel("tabState").setProperty("/selectedTab", sSelectedKey);
    },

    /**
     * 사이드 메뉴클릭 이동 이벤트 메소드
     */
    onSideMenuSelect(oEvent) {
      const sMenuKey = oEvent.getParameter("item").getKey();
      const sMsg = this.oBundle.getText("p_m_menuClick", [oEvent.getParameter("item").getText()]);
      MessageToast.show(sMsg);
      if (typeof sMenuKey === 'string' && sMenuKey.length > 0) {
        this.oRouter.navTo(sMenuKey);
      }
    },

    /**
     * 사이드 메뉴 닫기 버튼 (App.view.xml)
     */
    onCloseSideMenu(oEvent) {
      const oModel = this.getView().getModel("menuStr");
      const bFlag = this.getView().getModel("menuStr").getProperty("/sideVisible");
      if (!bFlag) return;
      oModel.setProperty("/sideVisible", false);
    },

    _openSideMenuPopover(sKey, sNowHash) {
      let oView = this.getView();
      let oPin = this.byId("pinBox");
      let bInit = false;
      if (!this._pPopover) {
        this._pPopover = Fragment.load({
          id: oView.getId(),
          name: "bix.main.view.SideMenu",
          controller: this
        }).then(function (oPopover) {
          oView.addDependent(oPopover);
          return oPopover;
        });

        bInit = true;
      }

      this._pPopover.then(function (oPopover) {
        const oTree = oPopover.getContent()[0].getItems()[0];
        // hash에 해당하는 id 찾아 클래스 지정
        oTree.collapseAll();

        //하위 메뉴 expand에 관련된 화살표 방향에 관련된 icon 초기화 
        for (let i = 0; i < oTree.getItems().length; i++) {
          //icon setting
          let aItems = oTree.getItems()[i].getAggregation("content")[0].getItems()
          let otargetIcon = aItems[aItems.length - 1]
          otargetIcon.setSrc("sap-icon://navigation-right-arrow")
        }

        //현재 클릭된 버튼의 key를 통해 해당 메뉴 expand 기능
        let oItem = oTree.getItems().find(o => o.getContent()[0].getItems()[1].getCustomData()[0].getValue() === sKey);
        const oIndex = oTree.indexOfItem(oItem);

        if (oIndex) {
          oTree.expand(oIndex);
          // 화살표 방향 icon setting
          let aItems = oTree.getItems()[oIndex].getAggregation("content")[0].getItems()
          let otargetIcon = aItems[aItems.length - 1]
          otargetIcon.setSrc("sap-icon://navigation-down-arrow");

          // 각 메뉴를 순회하며 해당하는 sHref setting 및 선택 지정되어있는 class 제거
          oTree.getItems().forEach((oItem) => {
            // class 제거
            oItem.removeStyleClass('sideMenu-select')
            // sHerf setting
            let sHref = this._makeHref(oItem.getBindingContext("main_menuModel").getObject())


            let oTarget = oItem.getContent()[0].getItems().find(oItem => oItem.mAggregations?._titleControl?.sId?.includes("link"))
            //identifier에서 <a> 요소 추출
            let oLink = oTarget?.mAggregations?._titleControl;
            //<a> 에 sHerf 셋팅
            oLink?.setHref(sHref)
          })

          // 현재 hash 데이터를 통해서 선택되어 있는 메뉴에 class 추가
          oTree.getItems().forEach((oItem) => {
            if (oItem.getBindingContext("main_menuModel").getObject().page_path !== sNowHash) {
              if (oItem.getBindingContext("main_menuModel").getObject().code === sNowHash) {
                oItem.addStyleClass('sideMenu-select')
              }
            } else {
              oItem.addStyleClass('sideMenu-select')
            }
          })
        }

        oPopover.openBy(oPin);
      }.bind(this));
    },
    /**
     * <a>에 지정하기 위한 href 주소 추출
     * @param {Object} oItem 선택한 메뉴와 매핑되는 객체
     * @returns 
     */
    _makeHref: function (oItem) {
      let sRouteName = "Route." + oItem.category + "." + oItem.code;
      let sHref = '#/' + this.getOwnerComponent().getRouter().getURL(sRouteName, {})
      return sHref;
    },

    /**
     * 사이드내비게이션에서 버튼 클릭시 진행되는 이벤트 관련
     * @param {Event} oEvent 
     */
    onPressSideMenu: function (oEvent) {
      this._pPopover.then(function (oPopover) {

        const oTree = oPopover.getContent()[0].getItems()[0];
        let oCurrentItem = oEvent.getParameter("listItem");

        let oIndex = oTree.indexOfItem(oCurrentItem);
        let aItems = oTree.getItems()[oIndex].getAggregation("content")[0].getItems()
        let otargetIcon = aItems[aItems.length - 1]

        // 열고 닫기 기능
        if (oEvent.getParameter("listItem").getExpanded()) {
          oTree.collapse(oIndex)
          otargetIcon.setSrc("sap-icon://navigation-right-arrow")
        } else {
          oTree.expand(oIndex)
          // icon setting
          otargetIcon.setSrc("sap-icon://navigation-down-arrow")
        }

        // hash에서 code 추출 -> sideNavigation은 expand 에 따라 class 초기화 선택되어 있는 메뉴에 class 더하기 위한 자료
        let sHash = hasher.getHash()
        let aHash = sHash.split("/")
        if (aHash[0] === 'pl') {
          sHash = aHash[3]
        } else {
          sHash = aHash[aHash.length - 1]
        }
        if (sHash === '') sHash = 'dashboard'

        // 현재 페이지 class add
        oTree.getItems().forEach((oItem) => {
          oItem.removeStyleClass('sideMenu-select')
        })

        //현재 hash에 해당하는 메뉴에 select style 추가
        oTree.getItems().forEach((oItem) => {
          if (oItem.getBindingContext("main_menuModel").getObject().page_path !== sHash) {
            if (oItem.getBindingContext("main_menuModel").getObject().code === sHash) {
              oItem.addStyleClass('sideMenu-select')
            }
          } else {
            oItem.addStyleClass('sideMenu-select')
          }

          let oTargetData = oItem.getBindingContext("main_menuModel").getObject()
          let sRouteName = "Route." + oTargetData.category + "." + oTargetData.code;
          let sHref = '#/' + this.getOwnerComponent().getRouter().getURL(sRouteName, {})

          let oTarget = oItem.getContent()[0].getItems().find(oItem => oItem.mAggregations?._titleControl?.sId?.includes("link"))
          //identifier에서 <a> 요소 추출
          let oLink = oTarget?.mAggregations?._titleControl;
          //<a> 에 sHerf 셋팅
          oLink?.setHref(sHref)
        })

        if (oEvent.getParameter("listItem").getBindingContext("main_menuModel").getObject().isApp !== "none") {
          oCurrentItem.getContent()[0].getItems()[1].fireTitlePress()
        }
      }.bind(this))
    },

    _navToDirect(oMenuModel, sKey) {

      let oInfo, sCode, sRouteName, sTargetName;
      let oComponentTargetInfo = {};

      oInfo = oMenuModel.find(o => o.ID === sKey);

      if (oInfo) {
        oInfo = oInfo;
        sCode = oInfo.code;
        sRouteName = "Route." + oInfo.category + "." + oInfo.code;
        sTargetName = "Target." + oInfo.category + "." + oInfo.code;
      } else {
        for (const menu of oMenuModel) {
          if (menu.Child && menu.Child.length > 1 && menu.Child.find(o => o.ID === sKey)) {
            oInfo = menu.Child.find(o => o.ID === sKey);
            sCode = oInfo.code;
            sRouteName = "Route." + oInfo.category + "." + oInfo.code;
            sTargetName = "Target." + oInfo.category + "." + oInfo.code;
          }
        }
      }

      if (oInfo.route) {
        oComponentTargetInfo = { [sTargetName]: { route: oInfo.route } }
      }
      if (oInfo.page_path) {
        let sRoute = "";
        // 추정 혹은 실적 pl일 경우 라우팅 되어있는 메뉴를 다시 눌렀을 경우 navTo 중단
        if (oInfo.page_path === hasher.getHash().split("/")[3]) return;
        if (oInfo.page_path === "actual") sRoute = "RouteActual";
        if (oInfo.page_path === "plan") sRoute = "RoutePlan";
        oComponentTargetInfo = { [sTargetName]: { route: sRoute } };
      } else {
        this._oEventBus.publish("menuRoute", "expand");
      }
      if (sCode) {
        this.getOwnerComponent().getRouter().navTo(sRouteName, {}, oComponentTargetInfo);
      }
      this._oEventBus.publish("pl", "setHashModel", { system: true })


      this._setTopIconBarSelection();
    },

    onNavToApp(oEvent) {
      const sKey = oEvent.getParameter("item")?.getKey() || oEvent.getSource().getCustomData()[0].getValue();
      const oMenuModel = this.getOwnerComponent().getModel("main_menuModel").getProperty("/");
      const oInfo = oMenuModel.find(o => o.ID === sKey);

      // hash에서 code 추출
      let sHash = hasher.getHash()
      let aHash = sHash.split("/")
      if (aHash[0] === 'pl') {
        sHash = aHash[3]
      } else {
        sHash = aHash[aHash.length - 1]
      }
      if (sHash === '') sHash = 'dashboard'


      if (!oInfo || oInfo.isApp !== 'none') {
        this._navToDirect(oMenuModel, sKey);
        if (this._pPopover) {
          this._pPopover.then(function (oPopover) {
            oPopover.close();
          });
        }
      } else if (oInfo.isApp === 'none') {

        this._openSideMenuPopover(sKey, sHash);

      }
    },

    /**
     * formatter 함수, [모듈화] 예정
     * @param {*} sTitle 
     * @returns 
     */
    formatI18nMenuTitle(sTitle) {
      let sI18nTitle = this.oBundle.getText(sTitle);
      return sI18nTitle;
    },

    // 메뉴전체보기 이벤트
    onViewAllMenu: function () {
      if (this.oDialog) {
        this._selectSetting();
        // 닫을때 오른쪽으로 사라지는 animation class 제거
        this.oDialog.removeStyleClass("close");
        this.oDialog.open();
      } else {
        // Fragment 호출
        this.loadFragment({
          id: "allMenuDialog",
          name: `bix.main.view.AllMenu`,
          controller: this,
        }).then(async (oDialog) => {
          // 메뉴 엔티티 요청
          let oCommonModel = new ODataModel({
            serviceUrl: "../odata/v4/cm/",
            synchronizationMode: "None",
            operationMode: "Server"
          })

          let aResults = await oCommonModel.bindList("/Menus", undefined, undefined, undefined, {
            $filter: "use_yn eq true and delete_yn ne true"
          }).requestContexts(0, Infinity)

          let aBData = await Promise.all(aResults.map(ctx => ctx.requestObject()));
          // dashboard 제거
          let aData = aBData.filter((o) => o.code !== 'dashboard')
          // tree 구조 생성
          let aTree = await Modules._getTreeData(aData, "ID", "Parent_ID")
          // 정렬 코드
          aTree = aTree.sort((a, b) => a.sort_order - b.sort_order);
          // 트리구조에서 부모가 없을경우 최상위로 올라오는 경우가 있음으로 1lv의 최상위 데이터만 남기기 위함
          aTree = aTree.filter((oParent) => oParent.Parent_ID === null);
          // 선택된 메뉴의 styleclass를 위한 데이터
          this.oDialog_tree_data = aBData;
          this.oDialog = oDialog;

          // 닫기 버튼 추가
          let oCustomHeader = new sap.m.Bar({
            contentRight: [
              new sap.m.Button({
                icon: "sap-icon://decline",
                press: function () {
                  oDialog.addStyleClass("close");
                  oDialog.close();
                }
              })
            ]
          })
          oDialog.setCustomHeader(oCustomHeader)

          // 각 메뉴를 유동적으로 생성하기 위한 코드
          // 1행에 5개의 큰 메뉴들이 존재하며, 5개 이상일 경우 5개씩 잘라서, 메뉴를 순차적으로 만들기 위한 코드
          for (let k = 0; k < aTree.length / 5; k++) {
            oDialog.addContent(new sap.m.HBox)
            let Index = 0;
            for (let i = k * 5; i < (k + 1) * 5; i++) {
              if (!!aTree[i]) {
                oDialog.getContent()[k].addItem(new sap.m.VBox) // 각 메뉴 세로 박스
                oDialog.getContent()[k].getItems()[Index].addStyleClass("allMenu-menuBox")
                // 각 메뉴 제목 타이틀 박스
                oDialog.getContent()[k].getItems()[Index].addItem(new sap.m.VBox)
                oDialog.getContent()[k].getItems()[Index].getItems()[0].addStyleClass("allMenu-titleBox")
                oDialog.getContent()[k].getItems()[Index].getItems()[0].addItem(
                  new sap.m.Label({
                    text: aTree[i].name
                  })
                )

                // 하위메뉴 정렬
                aTree[i].children = aTree[i].children.filter(child => child.card_info === null) // plgrid 관련 제거
                aTree[i].children = aTree[i].children.sort((a, b) => a.sort_order - b.sort_order);
                // 각 메뉴 하위 메뉴 링크 박스
                for (let j = 0; j < aTree[i].children.length; j++) {
                  // href 추출
                  let oInfo, sCode, sRouteName, sTargetName;
                  let oComponentTargetInfo = {};

                  oInfo = aTree.find(o => o.ID === aTree[i].children[j].ID);

                  if (oInfo) {
                    oInfo = oInfo;
                    sCode = oInfo.code;
                    sRouteName = "Route." + oInfo.category + "." + oInfo.code;
                    sTargetName = "Target." + oInfo.category + "." + oInfo.code;
                  } else {
                    for (const menu of aTree) {
                      if (menu.children && menu.children.length > 1 && menu.children.find(o => o.ID === aTree[i].children[j].ID)) {
                        oInfo = menu.children.find(o => o.ID === aTree[i].children[j].ID);
                        sCode = oInfo.code;
                        sRouteName = "Route." + oInfo.category + "." + oInfo.code;
                        sTargetName = "Target." + oInfo.category + "." + oInfo.code;
                      }
                    }
                  }

                  if (oInfo.route) {
                    oComponentTargetInfo = { [sTargetName]: { route: oInfo.route } }
                  }

                  this._hashData = null
                  let sHref = '#/' + this.getOwnerComponent().getRouter().getURL(sRouteName, {})

                  if (oInfo.page_path) {
                    let sRoute = "";
                    if (oInfo.page_path === "actual") sRoute = "RouteActual";
                    if (oInfo.page_path === "plan") sRoute = "RoutePlan";
                    oComponentTargetInfo = { [sTargetName]: { route: sRoute } };

                    this._hashData = {
                      detail: oInfo.detail_path,
                      detailSelect: "account",
                      detailType: "detail",
                      orgId: "5",
                      page: oInfo.page_path,
                      pageView: "table",
                      all: true
                    }

                    sHref += `&/#/${this._hashData.page}/table/${this._hashData.detail}`
                  }
                  oDialog.getContent()[k].getItems()[Index].addItem(new sap.m.VBox)
                  let oBox = oDialog.getContent()[k].getItems()[Index].getItems()[j + 1]
                  oBox.addStyleClass("allMenu-submenuBox")
                  oBox.addItem(
                    new sap.m.Link({
                      text: aTree[i].children[j].name,
                      href: sHref,
                      press: async function () {
                        if (sCode) {
                          await this.getOwnerComponent().getRouter().navTo(sHref, {})
                        }

                        // pl 관련 메뉴는 만들어진 link를 사용하여 nav to로 직접 접속하는 것이 불가,
                        // 처음 접속시 overview로 접속하게 되며,
                        // 그 다음에 eventbus를 통해 해당 하위 메뉴로 이동하는 코드
                        if (oInfo.page_path) {
                          this._oEventBus.publish("pl", "allMenu", this._hashData)
                        }
                        // 닫을때 오른쪽으로 사라지는 animation class
                        oDialog.addStyleClass("close");
                        oDialog.close();
                      }.bind(this)
                    }))
                }
                Index++;
              }
            }
          }

          this._selectSetting();
          oDialog.open();
          oDialog.addStyleClass("openState")
        })
      }
    },

    _menuRoute: function () {
      if (this._hashData) this._oEventBus.publish("pl", "allMenu", this._hashData)
    },

    /**
     * 현재의 hash 값을 통해 현재 페이지의 선택 class 추가 코드
     */
    _selectSetting: function () {
      let sHash = hasher.getHash()
      let aHash = sHash.split("/")
      let sSubHash, target, parentTargetName;

      if (aHash[0] === 'pl') {
        sHash = aHash[3]
        sSubHash = aHash[5]
        target = this.oDialog_tree_data.find(data => data.detail_path === sSubHash && data.page_path === sHash)
        parentTargetName = this.oDialog_tree_data.find(data => data.ID === target.Parent_ID).name;
      } else if (!sHash[0]) {
        parentTargetName = null
      } else {
        sHash = aHash[0]
        sSubHash = aHash[1]
        target = this.oDialog_tree_data.find(data => data.code === sSubHash && data.category === sHash)
        parentTargetName = this.oDialog_tree_data.find(data => data.ID === target.Parent_ID).name;
      }

      // hash값 참고하여 메뉴에 styleclass 추가
      let oItems = this.oDialog.getContent()[0].getItems();
      oItems.forEach((oItem) => {
        oItem.getItems().forEach((item) => {
          item.removeStyleClass("select")
        })
        if (oItem.getItems()[0].getItems()[0].getText() === parentTargetName) {
          let selectTarget = oItem.getItems().find(item => item.getItems()[0].getText() === target.name)
          selectTarget.addStyleClass("select")
        }

      })
    },

    /**
     * 사용자 메뉴얼 다운로드 메소드
     * - 사용자 메뉴얼 파일은 ui5 html5 정적 리소스로 배포중
     */
    onMenual: function () {
      URLHelper.redirect("./resource/manual/BIX_manual_v1.0_0916.pptx")
    },

    /**
     * 문의하기 팝업 버튼
     */
    onQuestion: async function () {
      if (!this.oDialog) {
        await this.loadFragment({
          id: this.getView().getId() + "--questionDialog",
          name: `bix.main.view.Question`,
          controller: this,
        }).then(async (oDialog) => {
          this.oDialog = oDialog;
        });
      }

      const oInquiryButton = Fragment.byId(this.getView().getId() + "--questionDialog", "toggleContainer");
      const aButton = oInquiryButton.getContent();
      aButton[1].firePress(true);  // 문의하기 버튼 클릭
      aButton[0].setPressed(false);

      this._bindFaqForm();  // FAQ 테이블 바인딩
      this._bindInquiryTable(); // 문의하기 테이블 바인딩
      this.oDialog.open();
    },

    /**
     * FAQ 문의 테이블 바인딩
     */
    _bindFaqForm: function () {
      const aFilters = new Filter([
        new Filter("delete_yn", FilterOperator.NE, true),
        new Filter("use_yn", FilterOperator.NE, false)
      ], true)

      this._bindFaqPanel(aFilters);
    },


    _bindFaqPanel: function (aFilters) {
      const sFaqVBox = Fragment.createId("questionDialog", "faqVBox");
      const sfaqTitle = Fragment.createId("questionDialog", "faqPanelTitle");
      const oVBox = this.byId(sFaqVBox);
      oVBox.setBusy(true);

      oVBox.bindAggregation('items', {
        path: "cm>/FaqHeader",
        filters: aFilters,
        //createdAt 기준으로 sort
        sorter: new Sorter("createdAt", true),
        parameters: {
          $count: true,
          $expand: "files"
        },
        template: new Panel({
          headerText: '{cm>title}',
          expandable: true,
          content: [
            new HBox({
              items: [
                new Text({ text: 'Q' }),
                new Title({ text: '{cm>title}' }),
              ]
            }),
            new HBox({
              renderType: 'Bare',
              width: "100%",
              alignItems: 'Center',
              items: [
                new Text({ text: 'A' }),
                new HTML({
                  content: "{cm>content}"
                }),
              ]
            }),
            new HBox({
              items: {
                path: 'cm>files',
                template: new Link({
                  width: '100%',
                  text: "{cm>name}",
                  subtle: true,
                  press: this.onDownloadFaqFile.bind(this),
                  icon: 'sap-icon://attachment'
                }).addStyleClass('sapUiTinyMarginEnd custom-inquiry-link'),
                templateShareable: false
              }
            }).addStyleClass('sapUiMediumMarginBegin')
          ]
        }).addStyleClass('custom-inquiry-panel'),

        events: {
          dataRequested: function () {
            oVBox.setBusy(false);
          }.bind(this),
          dataReceived: function (oEvent) {
            const oHeaderContext = oEvent.getSource().getHeaderContext();
            this.byId(sfaqTitle).setBindingContext(oHeaderContext, "cm");
            oVBox.setBusy(false);
          }.bind(this),
        },
      })
    },

    /** 
     *  문의하기 테이블 바인딩
     */
    _bindInquiryTable: function () {
      const sInquiryTable = Fragment.createId("questionDialog", "pInquiryTable");
      const sInquiryTitle = Fragment.createId("questionDialog", "pInquiryTitle");
      const oTable = this.byId(sInquiryTable);
      const oFilter = new Filter("Parent_ID", FilterOperator.EQ, null);

      // 테이블 바인딩
      oTable.bindRows({
        path: "cm>/QuestionAnswer",
        filters: oFilter,
        //createdAt 기준으로 sort
        sorter: new Sorter("createdAt", true),
        parameters: {
          $count: true
        },
        events: {
          dataRequested: function () {
            oTable.setBusy(true);
          }.bind(this),
          dataReceived: function (oEvent) {
            const oHeaderContext = oEvent.getSource().getHeaderContext();
            this.byId(sInquiryTitle).setBindingContext(oHeaderContext, "cm");

            const count = oHeaderContext.getObject()["$count"]
            Modules.setVisibleRowCount(oTable, count, this);

            oTable.setBusy(false);
          }.bind(this),
        },
      })
    },

    /**
      * 파일 다운로드
      * @param {sap.m.Link} oEvent 
      */
    onDownloadFaqFile: async function (oEvent) {
      const oLink = /** @type {sap.m.Link} */ oEvent.getSource();
      const oDownContext = oLink.getBindingContext('cm');
      const oDownData = oDownContext.getObject();
      const oDataModel = this.getOwnerComponent().getModel('cm');
      const sId = oDownData.ID;
      // const oFile = await Modules.getBindListData(oDataModel, '/FaqFile', null, null, new Filter('ID', FilterOperator.EQ, sId));
      const oFile = await oDataModel.bindContext(`/FaqFile('${sId}')`);
      const oFileData = await oFile.requestObject();

      const sNewUrl = this.formatFilePath(sId, oFileData.url);
      oDownContext.setProperty("url", sNewUrl);
      oDownContext.setProperty("type", oFileData.type);
      oDownContext.setProperty("size", oFileData.size);

      this.oUploadPluginInstance.download(oDownContext, true);
    },

    /**
       * 업로드셋 테이블 플러그인 활성화 완료 이벤트
       * @param {Event} oEvent 
       */
    onPluginActivated: function (oEvent) {
      this.oUploadPluginInstance = oEvent.getParameters()["oPlugin"];
    },

    /**
     * 썸네일 파일 경로 Formatter
     * @param {String} sId 파일 타입
     * @param {String} sUrl 임시 URL
     */
    formatFilePath: function (sId, sUrl) {
      if (sId) {  // ID가 있는 경우 -> 기존 아이템의 경우 경로 지정
        return `/odata/v4/cm/FaqFile('${sId}')/content`;
      } else {    // 임시 아이템의 경우 url 반환
        return sUrl;
      }
    },

    /**
     * 문의하기 팝업 상단 토글버튼 클릭 함수
     * @param {*} oEvent 
     * @param {*} sFlag 
     * @returns 
     */
    onPressInquiryButton: function (oEvent, sFlag) {
      const sInquiryButton = Fragment.createId("questionDialog", "toggleContainer");
      const aButton = this.byId(sInquiryButton).getContent();
      const sPressedKey = oEvent.getSource().getText();
      const oUiModel = this.getView().getModel('uiInquiryPopupModel');

      // 선택된버튼을 제외하고는 pressed false로 변경
      aButton.forEach(function (oButton) {
        const sKey = oButton.getText();
        // 클릭한 Button pressed = true 설정
        oButton.setPressed(sKey === sPressedKey);
      })

      if (sFlag === 'FAQ') {
        oUiModel.setProperty('/view', 'FAQ');
        oUiModel.setProperty('/titleText', '궁금한 점이 있으신가요?');
        oUiModel.setProperty('/inquiryCreateForm', false);
        this._bindFaqForm();  // FAQ 테이블 바인딩
        return
      }
      if (sFlag === 'QuestionTable') {
        oUiModel.setProperty('/view', 'QuestionTable');
        oUiModel.setProperty('/titleText', '무엇을 문의하고 싶으신가요?');
        oUiModel.setProperty('/inquiryCreateForm', false);
        this._bindInquiryTable(); // 문의하기 테이블 바인딩
        return
      }
    },
    /**
     *  FAQ 문의하기 검색 버튼
     */
    onSearchFAQ: function () {
      const sSearchValue = this.getView().getModel('uiInquiryPopupModel').getData().search;

      if (sSearchValue) {
        const aFilter = new Filter([
          new Filter("title", FilterOperator.EQ, sSearchValue),
          new Filter("delete_yn", FilterOperator.NE, true),
          new Filter("use_yn", FilterOperator.NE, false)
        ], true)
        
        this._bindFaqPanel(aFilter);
      } else {
        this._bindFaqForm();
      }
    },

    /**
     * 문의 팝업 페이지 이동 및 네비게이션 함수
     * @param {*} oEvent 
     * @param {*} sFlag 
     * @returns 
     */
    onInquiryNavigate: function (oEvent, sFlag) {
      let viewName;

      switch (sFlag) {
        case 'create': viewName = 'QuestionCreate' // 문의 생성 페이지
          break;
        case 'detail': viewName = 'QuestionDetail' // 문의 상세페이지
          break;
        case 'close': return this.oDialog.close(); // 팝오버 닫기
      }

      const oContext = oEvent?.getParameters()["rowContext"];
      const sId = oContext?.getObject("ID");
      const oInquiryView = Fragment.createId("questionDialog", viewName);
      const oView = this.byId(oInquiryView);

      if (oView) {
        const oController = oView.getController();
        oController.setInquiryForm(sId); // 상세페이지로 이동 할 시 ID 값 전달
      }
    },

    /**
     *  문의하기 팝업 date Formatter
     * @param {String} sValue 2025. 10. 25
     * @returns 
     */
    onDateFormat: function (sValue) {
      if (!sValue) return;
      const match = sValue.match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\./);
      if (match) {
        const year = match[1];
        const month = match[2].padStart(2, '0');
        const day = match[3].padStart(2, '0');
        const isoDate = `${year}-${month}-${day}`;
        const oDateInstance = DateFormat.getDateTimeInstance({ pattern: 'yyyy-MM-dd', UTC: true });
        return oDateInstance.format(new Date(isoDate));
      }
    },
    /**
     *  문의하기 팝업 처리 상태 포매터
     */
    onFormatStatus: function (sValue) {
      if (!sValue) return;
      const sTableId = Fragment.createId("questionDialog", 'pInquiryTable');
      const oTable = this.byId(sTableId);
      const aRows = oTable.getRows();

      aRows.forEach(oRow => {
        const oCells = oRow.getCells();

        oCells.forEach(cell => {
          const sPath = cell.getBinding('text').getPath();
          if (sPath === 'status/name') {
            const sStatus = cell.getBindingContext('cm').getObject('status').name;
            if (sStatus === '답변 대기') {
              cell.addStyleClass('custom-inquiry-table-status-wait');
            } else {
              cell.addStyleClass('custom-inquiry-table-status-com');
            }
          }
        });
      })
      return sValue;
    },

    _setInquiryPopupUiModel: function () {
      this.getView().setModel(new JSONModel({
        view: "QuestionTable",
        inquiryRead: false, // 팝오버 추가 문의하기 버튼
        edit: false,
        status: false,
        save: false, // 팝오버 문의하기 저장 버튼 enable
        titleText: '궁금한 점이 있으신가요?',
        inquiryCreateForm: false, // 추가 문의하기 생성 폼 visible
        uploadTable: false, // 생성 업로드 테이블 visibl
        search: undefined // FAQ 검색용 모델
      }), 'uiInquiryPopupModel');

    },
  });
});