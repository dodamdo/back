sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator",
  "bix/common/library/control/Modules",
  "bix/common/library/customDialog/OrgSingleSelect",
  "sap/ui/core/format/NumberFormat",
  "sap/ui/core/library",
], (Controller, JSONModel, MessageToast, Filter, FilterOperator, Modules, OrgSingleSelect, NumberFormat, coreLib) => {
  "use strict";

  /**
   * @typedef {sap.ui.base.Event} Event
   * @typedef {sap.m.Input} Input
   * @typedef {sap.ui.model.json.JSONModel} JSONModel
   * @typedef {sap.ui.model.odata.v4.Context} V4Context
   * @typedef {sap.m.Select} Select
   * @typedef {sap.ui.table.RowActionItem} RowActionItem
   * @typedef {sap.ui.table.Table} Table
   */
  return Controller.extend("bix.master.account.controller.Main", {
    /**
     * 조직 선택 Dialog
     */
    _orgSelectDialog: undefined,

    /**
     * 초기 실행 메소드
     */
    onInit: function () {
      const myRoute = this.getOwnerComponent().getRouter().getRoute("Main");
      myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
    },

    /**
     * 프로젝트 목록 페이지 라우팅 시 실행 코드
     */
    onMyRoutePatternMatched: async function (oEvent) {
      //초기 모델 설정  
      await this._setModel();

      // 데이터 호출
      this._dataSetting();
    },

    /**
     * 렌더링 전
     */
    onBeforeRendering: function () {
      this.getView().setBusy(true);
    },

    /**
     * 렌더링 후
     */
    onAfterRendering: function () {
      this.getView().setBusy(false);
    },

    /**
     * 초기 모델 셋팅 검색창 모델, 테이블 혹은 버튼 및 설정 관련 
     */
    _setModel: async function () {
      // 버전 데이터 모델
      const oModel = this.getOwnerComponent().getModel("cm");
      const oVerBinding = oModel.bindList(`/org_conversion_list_view`, null, null, null, {
        $select: "ver",
        $orderby: "ver desc"
      });
      const aVerContexts = await oVerBinding.requestContexts();
      let aVerData = aVerContexts.map(oContext => oContext.getObject());
      this.getView().setModel(new JSONModel(aVerData), "verModel");

      // 버전 데이터의 개수가 1보다 많을 때 visible true로 설정
      this.byId("verBox").setVisible(aVerData.length > 1);

      // 검색 초기모델
      this.getView().setModel(new JSONModel({ ver: aVerData[0].ver, orgType: "origin", }), "searchModel");

      this.getView().setModel(new JSONModel({
        edit: false,// true: 수정, false: 조회       
        hasPendingChanges: false, // update 항목 있을때 true
      }), "uiModel");

      // 개편 조직 모델
      const oBinding = oModel.bindContext(`/org_full_level`, null, {
        $filter: "org_tag eq 'C'",
        $select: "org_ccorg_cd,org_name"
      });
      const oRequest = await oBinding.requestObject();
      this.getView().setModel(new JSONModel(oRequest.value), "convertOrgModel");

      // 타입 모델
      const aType = [
        { key: "all", value: "전체" },
        { key: "labor", value: "인건비" },
        { key: "exp", value: "경비" },
        { key: "invest", value: "투자비" }
      ]
      this.getView().setModel(new JSONModel(aType), "typeModel");

      // 중계정 코드
      const oItemBinding = oModel.bindList(`/commitment_item_view`, null, null, null, {
        $select: "commitment_item,description",
        $orderby: "description"
      });
      const aItemContexts = await oItemBinding.requestContexts();
      let aItemData = aItemContexts.map(oContext => oContext.getObject());
      this.getView().setModel(new JSONModel(aItemData), "itemModel");

    },

    /**
     * 데이터 setting
     */
    _dataSetting: async function () {
      let oTable = this.byId("treeTable");
      oTable.setBusy(true);  // 로딩 시작 setBusy

      // 트리테이블 바인딩     
      await this._search();

      oTable.setBusy(false); // 데이터 로딩 종료
    },

    /**
     * 검색 버튼 클릭시 메서드 - 분기처리 및 데이터 바인딩 기능, 검색 완료 messageToast
     * this._search() - 검색 데이터로 목적 데이터 필터링 해서 tree 구조 생성
     * 수정 사항의 존재 유무로 분기처리
     */
    onSearch: async function (isFlag) {
      let oUiModel = this.getView().getModel("uiModel").getData() //분기처리를 위해 모델 가져옴
      let bFlag = !oUiModel.hasPendingChanges; // 변경되거나 추가된 내용이 있는지 없는지에 따라 분기 설정    

      if (bFlag) {
        await this._search(); // 검색용 내부 메서드(검색조건, 데이터 요청을 통해서 tree 구조 데이터 생성)
      } else { //수정사항이 존재할경우 검색 클릭시 메시지 박스 출현
        let bConfirm = await Modules.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 검색하시겠습니까?', '검색 확인');
        if (!bConfirm) return;

        await this._search(); // 검색용 내부 메서드(검색조건, 데이터 요청을 통해서 tree 구조 데이터 생성)
      }
      if (isFlag !== "notSearch") {
        MessageToast.show("검색이 완료되었습니다.");
        const oTable = this.byId("updatedOrgTable");
        oTable.unbindRows();
      }
    },

    /**
     * 검색 메서드 searchModel의 데이터와 서버에 데이터 요청해서 필터링을 통해 treeData 생성
     */
    _search: async function () {
      let oTable = this.byId("treeTable");
      oTable.setBusy(true);

      let oSearchData = this.getView().getModel("searchModel").getData() // 검색 칸 데이터 모아놓은 모델
      let aFilterDataTarget = await this._getData("/org_compare_view").catch((oErr) => {
        Modules.displayStatusForError(oTable.setBusy(true), oErr, oTable);
      });
      aFilterDataTarget.forEach(oData => oData.orgType = "origin");

      // 폐쇄조직 모델
      const oModel = this.getOwnerComponent().getModel("cm");
      const oCloseOrgBinding = oModel.bindContext(`/org_close_list_view`, null, {
        $select: "ccorg_cd,source",
        $filter: oSearchData.ccorg_cd ? `contains(ccorg_cd,'${oSearchData.ccorg_cd}')` : "'1' eq '1'",  // ccorg_cd 필터만 적용
      });
      const oCloseOrgRequest = await oCloseOrgBinding.requestObject();
      oCloseOrgRequest.value.forEach(oData => oData.orgType = "close");

      // 조직명 name 포함 조건으로 검색 
      if (oSearchData.name) {
        aFilterDataTarget = aFilterDataTarget.filter(sItem => sItem.name.toLowerCase().includes(oSearchData.name.toLowerCase()));
      }

      // 코스트센터코드 ccorg_cd 포함 조건으로 검색
      if (oSearchData.ccorg_cd) {
        aFilterDataTarget = aFilterDataTarget.filter(sItem => sItem.ccorg_cd.toLowerCase().includes(oSearchData.ccorg_cd.toLowerCase()));
      }

      // 버전 ver eq 조건으로 검색
      if (oSearchData.ver) {
        aFilterDataTarget = aFilterDataTarget.filter(sItem => sItem.ver === oSearchData.ver);
      }

      let aTreeData = [];
      if (aFilterDataTarget.length > 0) {
        let aflatData = await this._findUpper(aFilterDataTarget)      // 대상 데이터의 부모 데이터 찾고 데이터를 합쳐 Array 데이터 생성(treeSetting에 사용 가능하게 생성)
        aTreeData =  await Modules._getTreeData(aflatData, "id", "parent")         // tree구조로 바꿈      
        this._changeReset(); // 수정관련 값들 초기화
      }

      // 좌측 테이블 개수 설정
      this.byId("originOrgTitle").setText(`총 ${aFilterDataTarget.length} 개`);
      this.byId("closeOrgTitle").setText(`총 ${oCloseOrgRequest.value.length} 개`);
      this.getView().setModel(new JSONModel([...aTreeData, ...oCloseOrgRequest.value]), "treeModel");

      // 조직 타입 적용 (구조직, 폐쇄조직)
      let sOrgType = this.getView().getModel("searchModel").getProperty("/orgType");
      let oSegmentedButton = this.byId("orgTypeSegmentedButton");
      let oSelectedItem = oSegmentedButton.getItems().find(oItem => oItem.getKey() === sOrgType);
      oSegmentedButton.fireSelectionChange({ item: oSelectedItem });

      oTable.setBusy(false);
    },

    /**
     * @param {Array} aFilterDataTarget 검색칸의 searchField를 통해서 검색 조건에 해당하는 대상 객체를 모음
     * @returns 검색 조건에 해당하는 대상 객체의 모든 부모들을 aFlatData로부터 찾아서 tree 구조로 만들 리스트 형성
     */
    _findUpper: async function (aFilterDataTarget) {
      let aFlatData = await this._getData("/OrgTypeView"); // 새로 데이터 요청

      // 검색한 데이터의 parent가 있으면
      for( let i=0; i< aFilterDataTarget.length; i++){ //추가되는 모든 데이터를 돌면서 부모 찾음 
        if (!aFilterDataTarget.find(sItem => sItem.id === aFilterDataTarget[i].parent)) { // 해당 데이터의 부모가 만들고 있는 배열 안에 없을 경우 진행
          let oUpperData = aFlatData.find(sItem => sItem.id === aFilterDataTarget[i].parent) // 해당 데이터의 부모 찾기
          if(oUpperData){ // 해당 부모의 데이터가 있을 경우
            aFilterDataTarget.push(oUpperData) // 검색데이터에 배열 추가
          }          
        }
              
    }

      return aFilterDataTarget; // 대상 데이터의 부모들을 포함한 데이터 
    },

    /**
     * 데이터 불러오기
     * @param {String} sUrl 데이터 직접 바인딩 시 v4는 hierachy tree 구조 바인딩이 불가하므로, flatData 받아서 tree구조 만들기 위함.
     * @returns 
     */
    _getData: async function (sUrl) {
      let oModel = this.getOwnerComponent().getModel("cm"); //manifest의 모델 바인딩
      let aContexts = await oModel.bindList(sUrl, null, null, null).requestContexts(0, 10000); //데이터 요청, 기본은 100개 지정이어서 데이터 늘림
      let aData = await Promise.all(aContexts.map(oContext => oContext.requestObject())); // 요청한 데이터 배열 데이터로 변환
      return aData;
    },

    /**
     * 조직 타입 SegmendtedButton 변경 이벤트
     * @param {Event} oEvent 
     */
    onOrgTypeSelectionChange: function (oEvent) {
      let oSelectedItem = oEvent.getParameters()["item"];
      let sKey = oSelectedItem.getKey();

      // 좌측 테이블 모델 필터 변경
      let oTable = this.byId("treeTable");
      let oFilter = new Filter("orgType", "EQ", sKey);
      oTable.getBinding("rows").filter(oFilter);

      // 폐쇄조직일 때 테이블 flatMode 사용
      oTable.setUseFlatMode(sKey === "close");

      // uiModel 업데이트
      this.getView().getModel("searchModel").setProperty("/orgType", sKey);
    },

    /**
     * 우측 매핑 테이블 데이터 바인딩
     * @param {Event} oEvent 
     */
    onNavDetail: async function (oEvent) {
      const oModel = this.getOwnerComponent().getModel("cm");

      // 변경된 내용이 있으면 메시지박스로 확인  
      if (oModel.hasPendingChanges()) {
        let isConfirm = await Modules.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다.\n초기화하시겠습니까?', '초기화 확인');
        if (!isConfirm) return;
      }

      // 변경사항 취소
      oModel.resetChanges("Dummy");
      oModel.resetChanges("Save");

      const oSource = /** @type {RowActionItem} */ (oEvent.getSource());
      const oContext = oSource.getBindingContext("treeModel");

      // 테이블 바인딩
      let oUpdatedOrgTable = this.byId("updatedOrgTable");
      let oFilter = new Filter("origin_ccorg_cd", "EQ", oContext.getObject("ccorg_cd"));
      oUpdatedOrgTable.bindRows({
        path: "/org_conversion_table_view",
        filters: oFilter,
        parameters: {
          $$updateGroupId: "Dummy",
          $count: true,
          $orderby: "convert_ccorg_cd"
        },
        events: {
          dataRequested: () => {
            oUpdatedOrgTable.setBusy(true);
          },
          dataReceived: (oEvent) => {
            // Account Table Title에 count 설정
            let oHeaderContext = oEvent.getSource().getHeaderContext();
            this.byId("updateOrgCount").setBindingContext(oHeaderContext);

            this.byId("updateOrgTitle").setBindingContext(oContext, "treeModel");

            // noData 및 busy 설정
            oUpdatedOrgTable.setNoData("데이터가 없습니다.");
            oUpdatedOrgTable.setBusy(false);
          },
        },
      });
    },

    /**
     * 행추가 행삭제 이벤트 
     * @param {Event} oEvent 
     * @param {String} sFlag 
     */
    onUpdateOrgTableButton: async function (oEvent, sFlag) {
      const oContext = this.byId("updateOrgTitle").getBindingContext("treeModel");

      let oUpdatedOrgTable = this.byId("updatedOrgTable")
      const oBinding = oUpdatedOrgTable.getBinding("rows");
      if (sFlag === "Create") { // 행추가
        await oBinding.create({
          origin_ccorg_cd: oContext.getObject("ccorg_cd"),
          origin_org_name: oContext.getObject("name"),
          convert_ccorg_cd: null,
          convert_tp: "all",
          commitment_item: "all",
          ratio_int: 0
        })
      } else if (sFlag === "Delete") {  // 행삭제
        const oModel = this.getOwnerComponent().getModel("cm");

        // 선택한 행 삭제
        const aSelectData = oUpdatedOrgTable.getSelectedIndices();
        aSelectData.reverse().forEach(function (index) {
          let oContext = oUpdatedOrgTable.getContextByIndex(index);
          oContext.delete("Dummy");  // 다른 updateGroupId를 사용하여 화면 UI에서만 삭제

          // ID가 있는 경우에만 서버에 삭제 요청
          let oBindingObject = oContext.getObject();
          if (oBindingObject?.ID) {
            let oContext = oModel.bindContext(`/org_conversion('${oBindingObject.ID}')`, undefined, {
              $$updateGroupId: "Save"
            })
            oContext.getBoundContext().setProperty("delete_yn", true);
          }
        }.bind(this));

        // 테이블 행 선택 초기화
        oUpdatedOrgTable.clearSelection();

        // 저장 버튼 활성화를 위한 설정
        this.getView().getModel("uiModel").setProperty("/hasPendingChanges", true);
      }
    },

    /**
     * 조직 검색 Fragment Open
     * @param {Event} oEvent 
     */
    onOrgSelectDialogOpen: async function (oEvent) {
      let oSource = /** @type {Input} */ (oEvent.getSource());
      let oContext = /** @type {V4Context} */ (oSource.getBindingContext());

      this._orgSelectDialog = new OrgSingleSelect({
        fragmentController: this,
        bindingSource: oSource,
        returnValue: "org_ccorg_cd",  // Input에 넣을 필드
        level: "team",  // 보여줄 조직 레벨
        afterSave: function () {
          let oSelectedData = this._orgSelectDialog._oSelectedData;

          oContext.setProperty("convert_ccorg_cd", oSelectedData.org_ccorg_cd);
          oContext.setProperty("convert_org_name", oSelectedData.org_name);
        }.bind(this),
      });

      this._orgSelectDialog.open();
    },

    /**
     * Input Change Event
     * @param {Event} oEvent 
     * @param {String} sFlag 
     */
    onInputChange: function (oEvent, sFlag) {
      let oSource = /** @type {Input} */ (oEvent.getSource());

      // Input에 값이 비었을 때
      if (!oEvent.getParameters()["value"]) {
        oSource.setValueState(coreLib.ValueState.Error);
        oSource.setValueStateText("값을 입력해주세요.");
        return;
      }

      if (sFlag === "convert_ccorg_cd") { // 개편조직코드
        let sValue = oEvent.getParameters()["value"];
        let aItems = oSource.getSuggestionItems();
        let oSelectedItem = aItems.find(oItem => oItem.getKey() === sValue || oItem.getText() === sValue);
        const oBindingContext = /** @type {V4Context} */ (oSource.getBindingContext());

        // 조직 데이터 중 입력한 조직 유효성 검사
        if (!oSelectedItem) {
          oSource.setValueState(coreLib.ValueState.Error);

          // 올바르지 않은 코드일 때 개편조직명을 null로 설정
          oBindingContext.setProperty("convert_ccorg_cd", null);
          oBindingContext.setProperty("convert_org_name", null);
        } else {
          oSource.setValueState(coreLib.ValueState.None);

          // 올바른 코드일 때 개편조직명 설정
          oBindingContext.setProperty("convert_ccorg_cd", oSelectedItem.getKey());
          oBindingContext.setProperty("convert_org_name", oSelectedItem.getText());
        }
      } else if (sFlag === "commitment_item") { // 중계정코드
        let sValue = oEvent.getParameters()["value"].split(" ")[0];
        let aItems = oSource.getSuggestionItems();
        const oBindingContext = /** @type {V4Context} */ (oSource.getBindingContext());

        // 입력된 값이 중계정코드 또는 중계정명인 아이템
        let oSelectedItem = aItems.find(oItem => oItem.getKey() === sValue || oItem.getText() === sValue);

        // 중계정 유효성 검사
        if (!oSelectedItem) {
          // 올바르지 않은 코드일 때 개편조직명을 null로 설정
          oBindingContext.setProperty("commitment_item", null);
          oBindingContext.setProperty("commitment_item_description", null);

          oSource.setValueState(coreLib.ValueState.Error);
          oSource.setValue(sValue);
        } else {
          oSource.setValueState(coreLib.ValueState.None);
          oSource.setValue(`${oSelectedItem.getKey()} (${oSelectedItem.getText()})`);

          // 올바른 코드일 때 개편조직명 설정
          oBindingContext.setProperty("commitment_item", oSelectedItem.getKey());
          oBindingContext.setProperty("commitment_item_description", oSelectedItem.getText());
        }
      }
    },

    /**
     * Select 변경 이벤트
     * @param {Event} oEvent 
     */
    onTypeSelectChange: function (oEvent) {
      let oSource = /** @type {Select} */ (oEvent.getSource());
      const oBindingContext = /** @type {V4Context} */ (oSource.getBindingContext());
      const sPath = oSource.getBinding("selectedKey").getPath();
      const sKey = oEvent.getParameters()["selectedItem"].getKey();
      const aItemData = this.getView().getModel("itemModel").getData();

      if (sPath === "convert_tp") {
        // 타입에 따른 중계정코드 설정
        let sItemKey;
        if (sKey === "labor") {
          sItemKey = "C701101";
        } else if (sKey === "exp") {
          // 첫 번째 항목으로 고정
          sItemKey = aItemData[0].commitment_item;
        } else if (sKey === "invest") {
          sItemKey = "C713101";
        } else if (sKey === "all") {
          sItemKey = "all";
        }

        // 중계정코드 및 이름 설정
        const oCommitmentItem = aItemData.find(oItemData => oItemData.commitment_item === sItemKey);
        oBindingContext.setProperty("commitment_item", sItemKey);
        oBindingContext.setProperty("commitment_item_description", oCommitmentItem?.description || "");
      }
    },

    /**
     * 개편조직코드 Suggestion Item 클릭 이벤트
     * @param {Event} oEvent 
     * @param {String} sFlag 
     */
    onSuggestionItemSelected: function (oEvent, sFlag) {
      let oInput = /** @type {Input} */ (oEvent.getSource());
      let oSelectedItem = oEvent.getParameters()["selectedItem"];
      let oBindingContext = /** @type {V4Context} */ (oInput.getBindingContext());

      if (sFlag === "convert_ccorg_cd") { // 개편조직코드
        // 개편조직코드, 개편조직명 설정
        oBindingContext.setProperty("convert_ccorg_cd", oSelectedItem.getKey());
        oBindingContext.setProperty("convert_org_name", oSelectedItem.getText());
      } else if (sFlag === "commitment_item") { // 중계정코드
        oBindingContext.setProperty("commitment_item", oSelectedItem.getKey());
        oBindingContext.setProperty("commitment_item_description", oSelectedItem.getText());
      }

      // ValueState 해제
      // oInput.setValue(oSelectedItem.getKey());
      oInput.setValueState(coreLib.ValueState.None);
    },

    /**
     * 일괄적용 Input Livechange 이벤트
     * @param {Event} oEvent 
     */
    onRatioLiveChange: function (oEvent) {
      const oSource = /** @type {Input} */ (oEvent.getSource());

      let sValue = oSource.getValue();
      let sLastValue = oSource.getLastValue();
      let oNumberFormat = NumberFormat.getIntegerInstance({
        groupingEnabled: true,
        groupingSeparator: ','
      });
      let bCheck = !!oNumberFormat.format(sValue);

      sValue = sValue.includes('-') || sValue.includes('.') || !bCheck ? sLastValue : Number(sValue) > 100 ? '100' : sValue

      oSource.setValue(sValue);
    },

    /**
     * 테이블 행 선택 이벤트
     * @param {Event} oEvent 
     */
    onUpdatedOrgTableSelect: function (oEvent) {
      let oTable = /** @type {Table} */ (oEvent.getSource());

      // 선택한 행이 있을 때 true로 설정
      let isSelected = oTable.getSelectedIndices().length > 0;
      this.byId("deleteOrg").setEnabled(isSelected);
    },

    /**
     * uiModel 초기화와 변경사항 초기화
     */
    _changeReset: function () {
      // uiModel 초기화
      this.getView().setModel(new JSONModel({
        edit: false,// true: 수정, false: 조회       
        hasPendingChanges: false, // update 항목 있을때 true
      }), "uiModel");

      // 변경사항 초기화
      let oModel = this.getOwnerComponent().getModel("cm");
      oModel.resetChanges("Save");
      oModel.resetChanges("Dummy");
    },

    /**
     * 검색창 초기화
     */
    onSearchReset: async function () {
      let oUiModel = this.getView().getModel("uiModel").getData() //분기처리를 위해 모델 가져옴

      // 변경된 내용이 있으면 메시지박스로 확인  
      let bFlag = oUiModel.hasPendingChanges;
      if (bFlag) {
        let isConfirm = await Modules.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다.\n초기화하시겠습니까?', '초기화 확인');
        if (!isConfirm) return;
      }

      // searchModel 초기화 (제일 최신 버전을 기본값으로 설정)
      let oVerModel = this.getView().getModel("verModel");
      let oSearchModel = this.getView().getModel("searchModel");
      oSearchModel.setProperty("/ver", oVerModel.getProperty("/0/ver"));
      oSearchModel.setProperty("/name", null);
      oSearchModel.setProperty("/ccorg_cd", null);

      // table 초기화
      this._dataSetting();

      // 우측 테이블 바인딩 해제
      const oTable = this.byId("updatedOrgTable");
      oTable.unbindRows();

      MessageToast.show("검색조건이 초기화되었습니다.");
    },

    /**
     * 기존 연결 데이터 전부 삭제 
     */
    onDeleteAll: async function () {
      // 메세지박스 출력
      let isConfirm = await Modules.messageBoxConfirm('warning', '전체 연결을 삭제하시겠습니까?', '전체 삭제');
      if (!isConfirm) return;

      const oModel = this.getOwnerComponent().getModel("cm");
      const oDeleteBinding = oModel.bindList("/org_conversion", undefined, undefined, undefined, {
        $$updateGroupId: "Save"
      })
      const aDeleteContexts = await oDeleteBinding.requestContexts(0, Infinity);
      aDeleteContexts.forEach(oContext => {
        oContext.setProperty("delete_yn", true);
      })

      // 요청 전송
      oModel.submitBatch("Save").then(async function () {
        let aChanges = oModel.hasPendingChanges("Save");
        if (!aChanges) {
          MessageToast.show("전체 삭제가 완료되었습니다.");

          // 더미 바인딩 제거 및 새로고침
          oModel.resetChanges("Dummy");
          await oModel.refresh();

          // uiModel 초기화
          this.getView().setModel(new JSONModel({
            edit: false,// true: 수정, false: 조회       
            hasPendingChanges: false, // update 항목 있을때 true
          }), "uiModel");

          this.onSearch("notSearch");
        } else {
          Modules.messageBox('warning', '데이터 삭제에 실패했습니다.');
          return;
        };
      }.bind(this));
    },

    /**
     * Footer의 버튼 클릭 이벤트 (수정, 저장, 취소)
     * @param {Event} oEvent 
     * @param {String} sFlag Edit, Save, Cancel
     */
    onFooterButton: async function (oEvent, sFlag) {
      const oModel = this.getOwnerComponent().getModel("cm");
      const oUiModel = this.getView().getModel("uiModel");

      const oContext = this.byId("updateOrgTitle").getBindingContext("treeModel");

      const sCcorg_cd = oContext?.getObject("ccorg_cd");
      if (sFlag === "Edit") {  // 수정

        if (!sCcorg_cd) {
          MessageToast.show("기존조직을 선택해주세요.");
          return
        }
        oUiModel.setProperty("/edit", true);
      } else if (sFlag === "Save") {  // 저장
        // 테이블 데이터 반환
        let oTable = this.byId("updatedOrgTable");
        let aTableData = oTable.getBinding("rows").getContexts().map(oContext => oContext.getObject());

        // 개편조직코드, 중계정코드, 비율 유효성 검사
        let aConvertOrgData = this.getView().getModel("convertOrgModel").getData();
        let aItemData = this.getView().getModel("itemModel").getData();
        let oError = {};
        let hasError = !!aTableData.find(oTableData => {
          let aFilteredTableData = aTableData.filter(oData => oData.commitment_item === oTableData.commitment_item);

          // 개편조직코드, 중계정코드, 비율 
          let bOrg = aConvertOrgData.find(oData => oData.org_ccorg_cd === oTableData.convert_ccorg_cd);
          if (oTableData.convert_tp === "all") {
            var bItem = true;
          } else {
            var bItem = !!aItemData.find(oData => oData.commitment_item === oTableData.commitment_item);
          }
          var bRatio = (aFilteredTableData.reduce((iSum, oData) => iSum += Number(oData.ratio_int), 0) === 100);
          var isZero = !oTableData.ratio_int;

          // 유효하지 않을 때
          if (!bOrg) {
            oError.reason = "convert_ccorg_cd";
          } else if (!bItem) {
            oError.reason = "commitment_item";
          } else if (!bRatio) {
            oError.reason = "ratio";
          } else if (isZero) {
            oError.reason = "zero";
          }
          oError.data = oTableData;

          return (!bOrg || !bItem || !bRatio || isZero);
        });

        // 오류가 있을 때 메시지박스
        if (hasError) {
          // reason에 따른 메시지박스
          if (oError.reason === "convert_ccorg_cd") { // 개편조직코드
            if (!oError.data.convert_ccorg_cd) { // 개편조직코드가 입력되지 않았을 때
              Modules.messageBox('warning', `개편조직코드가 입력되지 않은 데이터가 존재합니다.`);
            } else {
              Modules.messageBox('warning', `개편조직코드 ${oError.data.convert_ccorg_cd}는 유효하지 않은 코드입니다.`);
            }
          } else if (oError.reason === "commitment_item") { // 중계정 코드
            if (!oError.data.commitment_item) { // 중계정코드가 입력되지 않았을 때
              Modules.messageBox('warning', `개편조직코드 ${oError.data.convert_ccorg_cd}의 중계정코드를 입력해주세요.`);
            } else {
              Modules.messageBox('warning', `중계정코드 ${oError.data.commitment_item}는 유효하지 않은 코드입니다.`);
            }
          } else if (oError.reason === "ratio") { // 비율
            Modules.messageBox('warning', `중계정코드 ${oError.data.commitment_item}의 합이 100이 아닙니다.`);
          } else if (oError.reason === "zero") {  // 비율의 값이 0
            Modules.messageBox('warning', `개편조직코드 ${oError.data.convert_ccorg_cd}, 중계정코드 ${oError.data.commitment_item}의 비율이 0입니다.`);
          }

          return;
        }

        // 저장 확인
        let bConfirm = await Modules.messageBoxConfirm('information', '저장하시겠습니까?', '조직 매핑 저장');
        if (!bConfirm) return;

        const aContexts = oTable.getBinding("rows").getContexts();

        // 생성을 위한 List Binding
        let oListBinding = await oModel.bindList("/org_conversion", undefined, undefined, undefined, {
          $$updateGroupId: "Save"
        })
        const oToday = new Date();
        const sToday = oToday.getFullYear().toString() + String(oToday.getMonth() + 1).padStart(2, "0") + String(oToday.getDate()).padStart(2, "0");


        // 컨텍스트 생성 및 수정 요청
        aContexts.forEach((oContext) => {
          const oData = oContext.getObject();

          if (oData.ID) { // ID가 있는 경우 수정
            const oContext = oModel.bindContext(`/org_conversion('${oData.ID}')`, undefined, {
              $$updateGroupId: "Save"
            }).getBoundContext();

            // oContext.setProperty("origin_ccorg_cd", oData.origin_ccorg_cd);
            // oContext.setProperty("origin_org_name", oData.origin_org_name);
            oContext.setProperty("convert_ccorg_cd", oData.convert_ccorg_cd);
            oContext.setProperty("convert_org_name", oData.convert_org_name);
            oContext.setProperty("convert_std_dt", sToday);
            // oContext.setProperty("convert_end_dt", "99991231");
            oContext.setProperty("commitment_item", oData.commitment_item);
            oContext.setProperty("convert_tp", oData.convert_tp);
            oContext.setProperty("ratio", Number(oData.ratio_int) / 100);
            oContext.setProperty("delete_yn", oData.delete_yn);
          } else if (oData.ratio_int !== 0) {  // 없으면 생성
            let oBindingObject = oContext.getObject();
            oListBinding.create({
              origin_ccorg_cd: oBindingObject.origin_ccorg_cd,
              origin_org_name: oBindingObject.origin_org_name,
              convert_ccorg_cd: oBindingObject.convert_ccorg_cd,
              convert_org_name: oBindingObject.convert_org_name,
              convert_tp: oBindingObject.convert_tp,
              commitment_item: oBindingObject.commitment_item,
              ratio: Number(oBindingObject.ratio_int) / 100,
              convert_std_dt: sToday,
            });
          }
        })

        // 요청 전송
        oModel.submitBatch("Save").then(async function () {
          let aChanges = oModel.hasPendingChanges("Save");
          if (!aChanges) {
            MessageToast.show("저장이 완료되었습니다.");

            // 더미 바인딩 제거 및 새로고침
            oModel.resetChanges("Dummy");
            await oModel.refresh();

            // uiModel 초기화
            this.getView().setModel(new JSONModel({
              edit: false,// true: 수정, false: 조회       
              hasPendingChanges: false, // update 항목 있을때 true
            }), "uiModel");

            //this.onSearch("notSearch");
          } else {
            Modules.messageBox('warning', '데이터 저장에 실패했습니다.');
            return;
          };
        }.bind(this));
      } else if (sFlag === "Cancel") {  // 취소
        // 확인 메세지박스 출력
        if (oModel.hasPendingChanges()) {
          let bConfirm = await Modules.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 취소하시겠습니까?', '취소 확인');
          if (!bConfirm) return;
        }

        // 변경사항 취소
        oModel.resetChanges("Dummy");
        oModel.resetChanges("Save");
        oModel.refresh();

        oUiModel.setProperty("/edit", false);

        // 모든 Input ValueState None으로 변경
        this.getView().getControlsByFieldGroupId("Input").forEach(object => {
          if (object.getFieldGroupIds().length > 0) {
            object.setValueState(coreLib.ValueState.None);
          }
        })
      }
    },

    /**
     * 타입 포매터
     * @param {String} sType 
     */
    onFormatType: function (sType) {
      let aTypeData = this.getView().getModel("typeModel").getData();
      return aTypeData.find(oData => oData.key === sType)?.value || null;
    },

    /**
     * 비율 컬럼 포매터
     * @param {String} sItem 중계정코드(commitment_item)
     * @param {Number} iRatio 비율(Ratio)
     */
    onFormatRatioValueState: function (sItem, iRatio) {
      if (iRatio === undefined) return;

      let oTable = this.byId("updatedOrgTable");
      let aTableData = oTable.getBinding("rows").getContexts().map(oContext => oContext.getObject());
      let aFilteredData = aTableData.filter(oData => oData.commitment_item === sItem);

      // 같은 중계정의 합이 100이 아니거나 ratio가 0인 경우
      let hasError = (aFilteredData.reduce((iSum, oData) => iSum += Number(oData.ratio_int), 0) !== 100) || !iRatio;
      let sValueState = hasError ? "Error" : "None";

      // Row 순회하면서 모든 비율 컬럼의 ValueState 설정
      let aRows = oTable.getRows();
      aRows.forEach(oRow => {
        // Context 없으면 return
        let oBindingContext = oRow.getBindingContext();
        if (!oBindingContext) return;

        const oBindingObject = oBindingContext.getObject();
        let aFilteredData = aTableData.filter(oData => oData.commitment_item === oBindingObject.commitment_item);
        let hasError = (aFilteredData.reduce((iSum, oData) => iSum += Number(oData.ratio_int), 0) !== 100);
        let isZero = !oBindingObject.ratio_int;
        let sValueState = hasError || isZero ? "Error" : "None";
        let sValueStateText = hasError ? "같은 중계정의 비율 합이 100이 되어야 합니다." : isZero ? "1 이상의 숫자를 입력하십시오." : null;

        const aRatioField = oRow.findAggregatedObjects(true, function (oControl) {
          return oControl.getFieldGroupIds?.().includes("Ratio");
        });
        if (!aRatioField) return;

        aRatioField[0].setValueState(sValueState);
        aRatioField[0].setValueStateText(sValueStateText);
      })

      return sValueState;
    },

    /**
     * 폐쇄조직 Source Formatter
     * @param {String} sSource 
     */
    onSourceFormatter: function (sSource) {
      if (!sSource) return;

      let sReplace = sSource.replace("org_total", "총인건비")
        .replace("pl_rodr", "수주조직")
        .replace("pl_sale", "매출조직")
        .replace("labor", "인건비")
        .replace("expense", "경비")
        .replace("invest", "투자비");

      let aResult = sReplace.split(",");
      aResult = aResult.sort();

      return aResult.join(", ");
    },
  });
});