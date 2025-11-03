sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast",
  "bix/common/library/control/Modules",
], (Controller, JSONModel, MessageToast, Modules) => {
  "use strict";

  /**
   * @typedef {sap.ui.base.Event} Event
   * @typedef {sap.m.MultiComboBox} MultiComboBox
   */
  return Controller.extend("bix.master.orgtype.controller.App", {

    onInit: function () {
      const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteOrgType");
      myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
    },

    onMyRoutePatternMatched: async function (oEvent) {
      this.getView().setBusy(true);

      Modules.setIconTab(oEvent); // hash 값 , 새로고침 시 메뉴, 사이드메뉴 select 모듈함수

      this._setModel(); //초기 모델 셋팅      

      await this._dataSetting(); // 초기 데이터 셋팅
      this.byId("orgTypeSelect").removeAllSelectedItems(); // 속성 타입 멀티 콤보박스 초기화

      this.getView().setBusy(false);
    },

    /**
     * 초기 모델 셋팅 검색창 모델, 테이블 혹은 버튼 및 설정 관련 
     */
    _setModel: async function () {
      this.getView().setModel(new JSONModel({}), "searchModel"); // 검색 초기모델
      this.getView().setModel(new JSONModel({
        edit: false,// true: 수정, false: 조회       
        hasUpdatingChanges: false, // update 항목 있을때 true
        hasCreateChanges: false, // create 항목 있을때 true -> 데이터 없을때 생성 관련
      }), "uiModel");

      this._contextCache = [];
    },

    /**
     * 데이터 setting
     * aFlatData 형식으로 받음
     * _treeSetting 통해서 hierachy 구조 생성
     */
    _dataSetting: async function () {
      let oTable = this.byId("treeTable");
      oTable.setBusy(true); // 로딩 시작 setBusy

      // 트리테이블 바인딩     
      let aTreeData = await this._search();
      // 내부 검색 메서드 - 검색조건을 통해서 데이터 추출 검색조건이 없을 경우 전체 데이터를 가져오는 역할이 가능
      this.getView().setModel(new JSONModel(aTreeData), "orgModel") // 데이터 바인딩      

      oTable.setBusy(false); // 데이터 로딩 종료
    },

    /**
     * 검색 버튼 클릭시 메서드 - 분기처리 및 데이터 바인딩 기능, 검색 완료 messageToast
     * this._search() - 검색 데이터로 목적 데이터 필터링 해서 tree 구조 생성
     * 수정 사항의 존재 유무로 분기처리
     */
    onSearch: async function () {
      let aTreeData; // return 관련 데이터
      let oUiModel = this.getView().getModel("uiModel").getData() //분기처리를 위해 모델 가져옴
      let bFlag = !oUiModel.hasUpdatingChanges && !oUiModel.hasCreateChanges; // 변경되거나 추가된 내용이 있는지 없는지에 따라 분기 설정              

      if (bFlag) {
        aTreeData = await this._search(); // 검색용 내부 메서드(검색조건, 데이터 요청을 통해서 tree 구조 데이터 생성)
        this.getView().setModel(new JSONModel(aTreeData), "orgModel") // 데이터 바인딩
        MessageToast.show("검색이 완료되었습니다.")
      } else { //수정사항이 존재할경우 검색 클릭시 메시지 박스 출현

        let isConfirm = await Modules.messageBoxConfirm('warning', "작성된 내용은 저장되지 않습니다. 검색하시겠습니까?", "검색 확인");
        if (!isConfirm) return;

        aTreeData = await this._search(); // 검색용 내부 메서드(검색조건, 데이터 요청을 통해서 tree 구조 데이터 생성)
        this.getView().setModel(new JSONModel(aTreeData), "orgModel") // 데이터 바인딩
        MessageToast.show("검색이 완료되었습니다.")
      }
    },

    /**
     * 검색 메서드 searchModel의 데이터와 서버에 데이터 요청해서 필터링을 통해 treeData 생성
     */
    _search: async function () {
      let oTable = this.byId("treeTable")
      oTable.setBusy(true)// 로딩 시작 setBusy

      let oSearchData = this.getView().getModel("searchModel").getData() // 검색 칸 데이터 모아놓은 모델
      const oModel = this.getOwnerComponent().getModel("cm"); //manifest의 모델 바인딩

      this._aOriginData = await Modules.getBindListData(oModel, "/OrgTypeView"); // 비교용 데이터 보존
      let aFilterDataTarget = await Modules.getBindListData(oModel, "/OrgTypeView"); // 서버에 전체 데이터 요청      

      // 속성타입 org_tp eq 조건으로 검색
      if (oSearchData.org_tp?.length > 0) {
        aFilterDataTarget = aFilterDataTarget.filter(sItem => oSearchData.org_tp.includes(sItem.org_tp))
        // 배열의 데이터를 포함하고 있는 객체들을 필터
      }

      // 조직명 name 포함 조건으로 검색 
      if (oSearchData.name) {
        aFilterDataTarget = aFilterDataTarget.filter(sItem => sItem.name.toLowerCase().includes(oSearchData.name.toLowerCase()))
      }
      // 조직코드 id eq 조건으로 검색
      if (oSearchData.id) {
        aFilterDataTarget = aFilterDataTarget.filter(sItem => sItem.id.toLowerCase() === oSearchData.id.toLowerCase())
      }
      // 코스트센터코드 ccorg_cd 포함 조건으로 검색
      if (oSearchData.ccorg_cd) {
        aFilterDataTarget = aFilterDataTarget.filter(sItem => sItem.ccorg_cd.toLowerCase().includes(oSearchData.ccorg_cd.toLowerCase()))
      }

      let aTreeData;
      if (aFilterDataTarget.length > 0) { // 해당데이터 없을경우 피해가기
        let aflatData = await this._findUpper(aFilterDataTarget)      // 대상 데이터의 부모 데이터 찾고 데이터를 합쳐 Array 데이터 생성(treeSetting에 사용 가능하게 생성)
        aTreeData = await Modules._getTreeData(aflatData, "id", "parent") // tree구조로 바꿈
        this._changeReset(); // 수정관련 값들 초기화
      }

      oTable.setBusy(false)// 로딩 시작 setBusy
      return aTreeData; // tree데이터 반환
    },

    /**
     * @param {Array} aFilterDataTarget 검색칸의 searchField를 통해서 검색 조건에 해당하는 대상 객체를 모음
     * @returns 검색 조건에 해당하는 대상 객체의 모든 부모들을 aFlatData로부터 찾아서 tree 구조로 만들 리스트 형성
     */
    _findUpper: async function (aFilterDataTarget) {
      const oModel = this.getOwnerComponent().getModel("cm");
      let aFlatData = await Modules.getBindListData(oModel, "/OrgTypeView"); // 새로 데이터 요청

      for (let i = 0; i < aFilterDataTarget.length; i++) { //추가되는 모든 데이터를 돌면서 부모 찾음 
        if (!aFilterDataTarget.find(sItem => sItem.id === aFilterDataTarget[i].parent)) { // 해당 데이터의 부모가 만들고 있는 배열 안에 없을 경우 진행
          let oUpperData = aFlatData.find(sItem => sItem.id === aFilterDataTarget[i].parent) // 해당 데이터의 부모 찾기
          if (oUpperData) { // 해당 부모의 데이터가 있을 경우
            aFilterDataTarget.push(oUpperData) // 검색데이터에 배열 추가
          }
        }
      }

      return aFilterDataTarget; // 대상 데이터의 부모들을 포함한 데이터 
    },

    /**
     * 수정에서 데이터 변경시 $$updateGroupId="update"를 통해서 데이터 수집
     * @param {Event} oEvent 
     */
    onChange: async function (oEvent) {
      let oUiModel = this.getView().getModel("uiModel").getData(); // 데이터 생성 혹은 추가시 uiModel 속성 업데이트용 모델
      const oSource = /** @type {*} */ (oEvent.getSource());
      let oChangeObject = oSource.getBindingContext("orgModel").getObject(); // 변경시의 최종 데이터 가져옴

      const oModel = this.getOwnerComponent().getModel("cm"); // 데이터 요청용 모델 바인딩
      let sBindingPathBase = "/OrgType" // 기본 path
      let sBindingPath = sBindingPathBase + "('" + oChangeObject.ccorg_cd + "')" //update용 path
      let aOrgTypeData = await Modules.getBindListData(oModel, sBindingPathBase); // 데이터 새로 요청     

      let bFlag = aOrgTypeData.some(oData => oData.ccorg_cd === oChangeObject.ccorg_cd)
      // 생성 및 수정 할 DB 컬럼
      const aFields =
        ["org_tp", "is_delivery", "kpi_use_yn", "kpi_sale_yn", "kpi_margin_yn", "kpi_margin_rate_yn", "kpi_contribute_yn", "kpi_ent_sga_yn", "kpi_dt_sale_yn",
          "kpi_profit_yn", "kpi_profit_rate_yn", "kpi_offshoring_yn", "kpi_non_mm_yn", "kpi_br_yn", "kpi_rohc_yn", "kpi_total_labor_yn", "kpi_sga_yn"
        ]

      //OrgType에 ccorg_cd key 를 통해서 데이터 있는지 없는지 확인
      if (bFlag) { //데이터 존재시 update, 데이터 없을시 create
        //update
        if (!this._contextCache[sBindingPath]) {
          let oContext = oModel.bindContext(sBindingPath, undefined, {
            $$updateGroupId: "update"
          })
          this._contextCache[sBindingPath] = await oContext.getBoundContext();
        }
        let oRequest = this._contextCache[sBindingPath]
        // 수정
        aFields.forEach(sField => {
          oRequest.setProperty(sField, oChangeObject[sField])
        })

        oUiModel.hasUpdatingChanges = oModel.hasPendingChanges("update") // uiModel의 update 관련 속성을 false -> true로 변경

      } else {
        // create
        if (oChangeObject.is_delivery === null) { oChangeObject.is_delivery = false } // notNull 속성 지정되있으므로, null 일경우 false로 지정

        let oBinding = oModel.bindList(sBindingPathBase, null, [], [], {
          $$updateGroupId: "create"
        });

        const oCreateData = {};
        ['ccorg_cd', ...aFields].forEach(sField => {
          oCreateData[sField] = oChangeObject[sField];
        })
        // 생성
        oBinding.create(oCreateData);

        oUiModel.hasCreateChanges = oModel.hasPendingChanges("create") // uiModel의 create 관련 속성을 false -> true로 변경
      }

      this.getView().getModel("uiModel").refresh(); // 모델의 setProperty가 위에서 작동이 어려워서, 데이터를 밀어넣고 모델 초기화로 적용
    },

    /**
     * 수정 저장 버튼 로직     
     * @param {Event} oEvent 
     * @param {String} sFlag 
     */
    onFooterButton: async function (oEvent, sFlag) {
      if (sFlag === "edit") { // 수정 버튼 클릭
        this.getView().getModel("uiModel").setProperty("/edit", true); //edit속성에 따라 버튼이 나타나고 사라지는 역할 수행
      } else if (sFlag === "save") { // 저장

        let isConfirm = await Modules.messageBoxConfirm('warning', '저장하시겠습니까?', '저장');
        if (!isConfirm) return;

        let oModel = this.getOwnerComponent().getModel("cm"); // manist 지정 model 바인딩
        await Promise.all([ // create, update로 만든 context 전부 실행
          oModel.submitBatch("create"),
          oModel.submitBatch("update"),
        ]).then(// 저장 성공 시                
          async () => {
            MessageToast.show("저장이 완료되었습니다.");
            await this._dataSetting(); // 데이터 새로불러오기

            // this._changeReset();
          }).catch((oError) => {// 저장 실패 시
            MessageToast.show("저장에 실패하였습니다.");
          });

      } else if (sFlag === "cancel") {     // 취소     

        let oUiModel = this.getView().getModel("uiModel").getData() // 분기 처리를 위해 uiModel 가져옴
        let bFlag = !oUiModel.hasUpdatingChanges && !oUiModel.hasCreateChanges; // 변경되거나 추가된 내용이 있는지 없는지에 따라 분기 설정        
        if (bFlag) { //변경 사항 없을시 
          // 데이터 요청
          await this._dataSetting();
          // uiModel의 edit를 false로 되돌리는 코드 대신 변경된 점 초기화 및, uiModel의 속성을 원래대로 돌리는 코드 사용
          this._changeReset();
        } else { //변경 사항 있을시 
          let isConfirm = await Modules.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 취소하시겠습니까?', '취소 확인');
          if (!isConfirm) return;

          // 데이터 요청
          await this._dataSetting();
          // 변경된 점 초기화 및, uiModel의 속성을 원래대로 초기화
          this._changeReset();

        }
      }
    },

    /**
     * uiModel 초기화와 변경사항 초기화
     */
    _changeReset: function () {
      // uiModel 초기화
      this.getView().setModel(new JSONModel({
        edit: false,
        hasUpdatingChanges: false,
        hasCreateChanges: false,
      }), "uiModel");

      // 변경사항 초기화
      let oModel = this.getView().getModel("cm");
      oModel.resetChanges("create");
      oModel.resetChanges("update");
    },

    /**
     * 검색창 초기화
     */
    onSearchReset: async function () {
      let oUiModel = this.getView().getModel("uiModel").getData() //분기처리를 위해 모델 가져옴
      let bFlag = !oUiModel.hasUpdatingChanges && !oUiModel.hasCreateChanges; // 변경되거나 추가된 내용이 있는지 없는지에 따라 분기 설정              

      if (bFlag) {
        // searchModel 초기화
        this.getView().setModel(new JSONModel(), "searchModel");
        //  MultiComboBox 초기화
        // this.byId("orgTypeSelect").setSelectedKeys([]);


        // table 초기화      
        await this._dataSetting();
        MessageToast.show("검색조건이 초기화되었습니다.");
      } else { //수정사항이 존재할경우 검색 클릭시 메시지 박스 출현

        let isConfirm = await Modules.messageBoxConfirm('warning', "작성된 내용은 저장되지 않습니다. 초기화하시겠습니까?", "초기화 확인");
        if (!isConfirm) return;

        // searchModel 초기화
        this.getView().setModel(new JSONModel(), "searchModel")
        // table 초기화      
        await this._dataSetting();
        MessageToast.show("검색조건이 초기화되었습니다.");

      }
    },

    /**
     * 검색창 - 속성 타입 변경 이벤트
     * @param {Event} oEvent 
     */
    // onSelectionChange: function (oEvent) {
    //   const oSelect = /** @type {MultiComboBox} */ (oEvent.getSource()); // 속성 타입 Select
    //   const aSelectedItems = oSelect.getSelectedItems(); //이벤트로부터 선택된 아이템들의 정보 가져옴
    //   const aSelectedKeys = aSelectedItems.map((oItem) => {
    //     return oItem.getKey() //선택된 아이템들의 키를 배열에 모음
    //   })

    //   if (aSelectedKeys[0]) { //배열의 첫번째 값이 없을 경우에는 /ort_tp에 null을 setting 하여 검색에서 빈 배열 검색하는 경우를 회피
    //     this.getView().getModel("searchModel").setProperty("/org_tp", aSelectedKeys);
    //   } else {
    //     this.getView().getModel("searchModel").setProperty("/org_tp", null);
    //   }
    // }
  });
});