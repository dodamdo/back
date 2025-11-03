
sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast",
  "bix/common/library/control/Modules",
  "bix/common/library/customDialog/OrgSingleSelect",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator",
  "sap/ui/model/Sorter",
    "sap/ui/core/Messaging",
], (Controller, JSONModel, MessageToast, Modules, OrgSingleSelect, Filter, FilterOperator, Sorter, Messaging) => {
  "use strict";

  /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.ui.model.json.JSONModel} JSONModel
     * @typedef {sap.m.Input} Input
     */
  return Controller.extend("bix.master.orgaccessible.controller.App", {
    /**
     * 조직명 선택 dialog
     */
    _oOrgSingleSelectDialog: undefined,

    onInit() {
      const myRoute = this.getOwnerComponent().getRouter().getRoute("Routeorgaccessible");
      myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
    },

    onMyRoutePatternMatched: async function (oEvent) {
      await this._setModel() //초기 모델 셋팅
      Modules.setIconTab(oEvent); // hash 값 , 새로고침 시 메뉴, 사이드메뉴 select 모듈함수
    },
    /**
     * 초기 모델 셋팅
     */
    _setModel: async function () {
      // visible관련 uiModel 셋팅
      this.getView().setModel(new JSONModel({
        edit: false, // 수정 / 저장, 취소 버튼 전환용
      }), "uiModel"); // Ui 초기모델                      

      this.getView().setModel(new JSONModel({
        emp_no: "",
        org_name: "",
        BIXregist: "",
      }), "searchModel"); // 검색 모델

      // BIX 등록여부 관련 Select Model 설정
      this.getView().setModel(new JSONModel(
        [{value:"", name:"전체"},
          {value:true, name:"BIX"},
          {value:false, name:"HR"}
        ]), "registModel"); // 검색 모델

      // BIX 등록여부 관련 및 삭제 유효 여부 Select Model 설정
      this.getView().setModel(new JSONModel(
        [{value:"", name:"전체"},
          {value:true, name:"유효"},
          {value:false, name:"무효"}
        ]), "activeModel"); // 검색 모델

      // 근무형태 데이터 모델 설정 (여러번 호출해 로드가 많아서 JSONModel로 변경)        
      // let oCodeContext = oModel.bindContext("/GetCodeItemView(category='working_type')/Set");
      // let oCodeData = await oCodeContext.requestObject();
      // this.getView().setModel(new JSONModel(oCodeData.value), "codeModel");

      // 조직 레벨이 부문 또는 본부인 조직 데이터만 반환
      const oModel = this.getOwnerComponent().getModel("cm");
      const aFilters = new Filter("org_level", FilterOperator.EQ, "div");
      const aOrgData = await Modules.getBindListData(oModel, "/get_available_org_list(minLevel='hdqt',maxLevel='div')", null, null, aFilters);
      this.getView().setModel(new JSONModel(aOrgData), "orgModel");

      //시스템 에러 메시지 등의 메시지 수신
      //모든 메시지 삭제
      Messaging.removeAllMessages();

      //massageModel 설정
      let oMessageModel = Messaging.getMessageModel();
      this.getView().setModel(oMessageModel, "messageModel")
      
      await this._tableSetting();
    },

    /**
     * 매출조직명 Dialog Open
     * @param {Event} oEvent 
     */
    onOrgSingleSelectDialogOpen: async function (oEvent) {
      //해당 칸에 바인딩되어있는 데이터를 fragment에 전달하기 위한 source
      let oSource = oEvent.getSource();
      // fragment setting 
      this._oOrgSingleSelectDialog = new OrgSingleSelect({
        fragmentController: this,
        bindingSource: oSource,
        maxSelectLevel: "div",
        minSelectLevel: "hdqt",
      });

      // fragment open
      this._oOrgSingleSelectDialog.open();
    },

    /**
     * 사번의 입력용, 숫자 제외하고 다 제거 후, 5개 이상일 경우 5개로 고정
     * @param {*} oEvent 
     */
    onNumberLimit: function(oEvent){      
      let sResult = oEvent.getSource().getValue() // 입력된 내용
      sResult = sResult.replaceAll(/[^0-9]/g, "") // 숫자를 제외한 나머지 다 제거

      if(sResult.length > 5){ // 입력된 내용의 string 길이 6개 이상일 경우 5개로 만듬.
        sResult = sResult.substring(0,5)
      }
      oEvent.getSource().setValue(sResult)
      if(sResult.length === 5){
        this._checkValue(oEvent, 'update')
      }
      
      this._checkSearchInput();
      
    },
   
    /**
     * 검색
     */
    _Search: async function(){
      await this._tableSetting();      
    },

   /**
    * 검색 버튼 로직
    * @returns 사번 혹은 조직명이 맞지 않으면 MesseageToast 및 return
    */
    onSearch: async function () {
      // 신규 혹은 수정 사항 있을 경우 messageBox
      let aData = this.getView().getModel("orgAcessibleModel").getData()
      let oFindData = aData.find(oData=>oData.state === "Information" || oData.state === "Error")
      if (oFindData) {
          let bConfirm = await Modules.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 검색하시겠습니까?', '검색');
          if (!bConfirm) return;
      } else {
        if(this.getView().getModel("uiModel").getProperty("/edit")){
        let bConfirm = await Modules.messageBoxConfirm('warning', '수정이 취소됩니다. 검색하시겠습니까?', '검색');
          if (!bConfirm) return;
        }
      }

      
    
      let bFlag = this._checkSearchInput(); // 사번 혹 조직명 check
      if(bFlag){
        MessageToast.show("검색 필드를 확인해주세요.")
        return
      }
      await this.getView().getModel("uiModel").setProperty("/edit", false)
      await this._Search();

    },
    onReset: async function(){
      let aData = this.getView().getModel("orgAcessibleModel").getData()
      let oFindData = aData.find(oData=>oData.state === "Information" || oData.state === "Error")
      if (oFindData) {
          let bConfirm = await Modules.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 초기화하시겠습니까?', '초기화');
          if (!bConfirm) return;
      }
      await this.getView().setModel(new JSONModel({
        emp_no: "",
        org_name: "",
        BIXregist: "",
        active_yn: ""
      }), "searchModel"); // 검색 모델
      await this.getView().getModel("uiModel").setProperty("/edit", false)
      await this._Search();
    },
    /**
     * search Parameter에 유효성 검사
     */
    _checkSearchInput: function (){
      // 검색 메서드 진행 관련 Flag
      let bFlag = false;
      // FieldGroupId Search와 Input 종류를 검색
      let aControls = this.getView().findAggregatedObjects(true)
      aControls = aControls.filter(oControl => oControl.isA("sap.m.Input"))
      let aMatchedControls = [];
      
      aControls.forEach(
        function(oControl){
          let aGroupids = oControl.getFieldGroupIds && oControl.getFieldGroupIds();
          if(Array.isArray(aGroupids) && aGroupids.includes("Search")){
            aMatchedControls.push(oControl)
          }
        }
      )
      // 사번 체크
      let oControlEmp = aMatchedControls.find(oControl => oControl.getId().includes("emp_no"))
      if(oControlEmp){
        if(oControlEmp.getValue().length === 5 || oControlEmp.getValue().length === 0 ){
          oControlEmp.setValueState("None")
        } else {
          oControlEmp.setValueState("Error")
          oControlEmp.setValueStateText("사번은 5자리의 숫자가 필요합니다.")  
          bFlag = true;
        }
      }

      // 조직명 체크
      let oControlOrg = aMatchedControls.find(oControl => oControl.getId().includes("org_select"))
      
      if(oControlOrg){
        if(!!oControlOrg.getValue()){ // 입력 데이터가 없을 경우 pass 하게 진행
          let oTarget = oControlOrg.getSuggestionItems().find(oOrg => oOrg.getText() === oControlOrg.getValue()) // suggestionItems안에서 해당 데이터 있는지 확인
          if(!!oTarget){
            oControlOrg.setValueState("None")
          } else {
            oControlOrg.setValueState("Error")
            oControlOrg.setValueStateText("해당되는 조직이 없습니다.")            
            bFlag = true;
          }
        } else {
          oControlOrg.setValueState("None")
        }
      }

      return bFlag
    },

    /**
     * searchModel의 데이터를 바탕으로 검색해서 테이블 셋팅
     */
    _tableSetting: async function () {
      this.byId("orgAcessibleTable").setBusy(true)
      // 검색칸의 데이터에 따른 filter 생성
      const oSearchModel = this.getView().getModel("searchModel").getData()
      const oUiModel = this.getView().getModel("uiModel").getData()
      let aFilter = [];
      // 사번 검색창
      if(oSearchModel.emp_no){
        let oFilter = new Filter({path : "emp_no", operator : FilterOperator.EQ, value1 : oSearchModel.emp_no})
        aFilter.push(oFilter)
      }
      // 조직명 검색창 (id로 검색)
      if(oSearchModel.org_name){
        let sOrg_id = this.getView().getModel("orgModel").getData().find(oData => oData.org_name === oSearchModel.org_name).org_id
        let oFilter = new Filter({path : "org_id", operator : FilterOperator.EQ, value1 : sOrg_id})
        aFilter.push(oFilter)
      }

      // BIX 등록여부
      if(oSearchModel.BIXregist){
        let oFilter = new Filter({path : "bix_auth", operator : FilterOperator.EQ, value1 : oSearchModel.BIXregist})
        aFilter.push(oFilter)
      }
      

      // 권한유효여부
      if(oSearchModel.active_yn){
        let oFilter = new Filter({path : "active_yn", operator : FilterOperator.EQ, value1 : oSearchModel.active_yn})
        aFilter.push(oFilter)
      }
      
      // 삭제 여부
      if(oSearchModel.delete_yn){
        let oFilter = new Filter({path : "delete_yn", operator : FilterOperator.EQ, value1 : oSearchModel.delete_yn})
        aFilter.push(oFilter)
      }        

      // filter조건 and로 묶음
      const andFilter = new Filter(aFilter, true);

      // sorter
      const oSorter = [new Sorter("bix_auth", true), new Sorter("delete_yn", false) ]

      const oModel = this.getOwnerComponent().getModel("cm");
      let aData = await Modules.getBindListData(oModel, "/org_accessible_emp_mgt_view", null, oSorter, andFilter, null)

      await aData.forEach(oData => {
        //active_yn의 값에 따라 state 지정 last_는 초기 상태 저장 요소
        oData['state']="None"
        oData['last_state']="None"

        oData['last_emp_no'] = oData["emp_no"]
        oData['last_org_name'] = oData["org_name"]
        oData['last_order_type'] = oData["order_type"]
        oData['last_end_date'] = oData["end_date"]
        oData['last_delete_yn'] = oData["delete_yn"]
        
     
        
      })
      this.getView().setModel(new JSONModel(aData), "orgAcessibleModel"); // 검색 모델
      // 데이터 변경을 통한 state update input의 veluehelprequest는 inputdml chage와 livechange를 벗어나기에 사용
      // data change에 따라 발동
      this.getView().getModel("orgAcessibleModel").attachPropertyChange(
        function(oEvent){
          let sEditFlag = false
          let oTarget = oEvent.getSource().getData()[0]        
          if(oTarget["emp_no"] !== oTarget["last_emp_no"]) sEditFlag = true
          if(oTarget["org_name"] !== oTarget["last_org_name"]) sEditFlag = true        
          if(oTarget["order_type"] !== oTarget["last_order_type"]){
            if(oTarget["order_type"] !== "NULL"){ // 근무형태에는  NULL이라는 선택지 존재 이 NULL은 ""값을 지정해야하므로 사용
              sEditFlag = true
            }
          } 
          if(oTarget["end_date"] !== oTarget["last_end_date"]) sEditFlag = true        
          if(oTarget["delete_yn"] !== oTarget["last_delete_yn"]) sEditFlag = true

          if(sEditFlag){
            if(oTarget['last_state']!=='Information'){ // 신규 생성일때는 수정상태로 바뀌지 않음.
              oTarget['state'] = 'Error' // 수정 상태
            }
          } else {
            oTarget['state'] = oTarget['last_state']
          }

          this._checkValue(null, 'update')
      }.bind(this))

      this.getView().getModel("uiModel").setProperty("/count", aData.length) // 테이블 데이터 갯수
      this.byId("orgAcessibleTable").setBusy(false)
    },

    /**
     * @param {*} oEvent 
     * @param {String} sFlag 하단 버튼 종류 edit : 수정 / save : 저장 / cancel : 취소
     */
    onFooterButton: async function (oEvent, sFlag) {
      await this._valueStateReset();
      if (sFlag === "edit") {
        // BIX 등록여부 true인 데이터만 수정 가능하게 진행 => BIX등록여부 true로 강제 조정 후 search 발동
        this.getView().getModel("searchModel").setProperty("/BIXregist", true)
        this.getView().getModel("uiModel").setProperty("/edit", true)        

        
        await this._Search();
      } else if (sFlag === "save") {// 저장 버튼 
        // 변경점이 없을 경우 메세지 토스트 후 반려
        let aData = this.getView().getModel("orgAcessibleModel").getData()
        let aState = aData.filter(oData=>oData.state === "Information" || oData.state === "Error")
        
        if(aState.length === 0){
          MessageToast.show("변경사항이 없습니다.")
          return;
        }

        // 데이터 유효성 검사
        let bCheckFlag = await this._checkValue(oEvent, 'save');
        if(bCheckFlag){
          MessageToast.show("입력 필드를 확인해주세요.")
          return
        }

        // 저장 confirm 로직
        let bConfirm = await Modules.messageBoxConfirm('information', '저장하시겠습니까?', '저장');
        if (!bConfirm) return;

        
        await this._dataSubmit(aData);
      } else if (sFlag === "cancel") {
        // 신규 혹은 수정 사항 있을 경우 messageBox
        let aData = this.getView().getModel("orgAcessibleModel").getData()
        let oFindData = aData.find(oData=>oData.state === "Information" || oData.state === "Error")
        if (oFindData) {
            let bConfirm = await Modules.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 취소하시겠습니까?', '취소 확인');
            if (!bConfirm) return;
        }

        //검색창 초기화        
        await this._Search();
        this.getView().getModel("uiModel").setProperty("/edit", false)
      }
    },

    _valueStateReset: function (){
      let oTable = this.byId("orgAcessibleTable")
      // this.getView().getModel("uiModel").setProperty("/saveable", true)

      let aRows = oTable.getRows()
      aRows.forEach((oRow)=>{
        oRow.getCells()[0].getItems().find(oItem => oItem.isA("sap.m.Input"))?.setValueState("None")
        oRow.getCells()[1].getItems().find(oItem => oItem.isA("sap.m.Input"))?.setValueState("None")
        oRow.getCells()[2].getItems().find(oItem => oItem.isA("sap.m.Input"))?.setValueState("None")
        oRow.getCells()[4]?.setValueState("None")
        oRow.getCells()[4]?.removeStyleClass("error")
      })
    },
    /**
     * 사번과 조직이 필수값으로 존재하는지 체크
     */
    _checkValue: async function(event, type){ // type : 일반 스크롤용 조건, 저장용 조건
      let bEditFlag = this.getView().getModel("uiModel").getProperty("/edit") //수정 상태일때만 validation check
      if(bEditFlag){
        let sFlag = false;
        let oTable = this.byId("orgAcessibleTable")
        let aModelData = this.getView().getModel("orgAcessibleModel").getData()      
        let aRows = oTable.getRows()

        if(type === 'save'){
          let oFilter = new Filter({path : "bix_auth", operator : FilterOperator.EQ, value1 : true})
        let oModel = this.getView().getModel("cm")
        this._checkData = await Modules.getBindListData(oModel, "/org_accessible_emp_mgt_view", null, null, oFilter, null)
        }        

        await aRows.forEach((oRow)=>{
           
          let oFirstInput = oRow.getCells()[1].getItems().find(oItem => oItem.isA("sap.m.Input"))
          if(oFirstInput.getBinding("value").getContext()){ // 바인딩되어잇는 모델 데이터 있는지 판별
            // 사번 체크
            let sFirstValue = oFirstInput.getValue()
            let bFirstFlag;
            if (type === 'update'){
              bFirstFlag = (sFirstValue.length === 5 || sFirstValue.length === 0)              
            } else {
              bFirstFlag = (sFirstValue.length === 5)
            }
             
            if(bFirstFlag){
              oFirstInput.setValueState("None")
              if(sFirstValue.length === 0){
                sFlag=true;
              }

            } else { 
              oFirstInput.setValueState("Error")
              oFirstInput.setValueStateText("사번은 5자리의 숫자가 필요합니다.")
              
              sFlag = true;
            }

            // 조직 체크
            
            let oSecondInput = oRow.getCells()[2].getItems().find(oItem => oItem.isA("sap.m.Input"))
            let sSecondValue = oSecondInput.getValue()
            let bSecondFlag;
            if (type === 'update'){
              bSecondFlag = (aModelData.find(oData => oData.org_name === sSecondValue) || sSecondValue === '')              
            } else {
              bSecondFlag = aModelData.find(oData => oData.org_name === sSecondValue)
            }
            if(bSecondFlag){
              oSecondInput.setValueState("None")
              if(sSecondValue === ''){
                sFlag = true
              }
              } else {
                oSecondInput.setValueState("Error")
                oSecondInput.setValueStateText("해당되는 조직이 없습니다.")
                
                sFlag = true;
              }

            // 해당 년월 체크
            let oDatePicker = oRow.getCells()[4]
            oDatePicker.setValueState("None")
            oDatePicker.removeStyleClass("error")
            let bDeleteState = oRow.getRowBindingContext().getObject().delete_yn
            if(!bDeleteState){            
              let sDateValue = oDatePicker.getValue().replaceAll("-","")          
              let dToday = new Date()
              let dMinDate = new Date(dToday.getFullYear(),dToday.getMonth(),dToday.getDate()+1)
              if(sDateValue.length !==8){
                oDatePicker.setValueState("Error")
                oDatePicker.addStyleClass("error")
                oDatePicker.setValueStateText("형식이 맞지 않습니다.(9999-01-01)")
                
                sFlag = true;
              } else {
                let dDateValue = new Date(sDateValue.substring(0,4),sDateValue.substring(4,6)-1,sDateValue.substring(6,8))            
                if(dMinDate > dDateValue){ // 입력된 기한이 제한 유효기한이상인지 확인
                  oDatePicker.setValueState("Error")
                  oDatePicker.addStyleClass("error")
                  
                  oDatePicker.setValueStateText(`유효기간이 맞지 않습니다.\n(최소 유효 기간 : ${dMinDate.getFullYear()}-${String(dMinDate.getMonth()+1).padStart(2,"0")}-${String(dMinDate.getDate()).padStart(2,"0")})`)
                  sFlag = true;
                }
              }            
            }          

            // 중복 데이터 체크(save일 경우에는 전체 데이터 받아서 비교 필요 신규 데이터만 해당)
            if (type === "save"){
              let oData = oRow.getBindingContext("orgAcessibleModel").getObject()
              if(oData.state === "Information"){
                let checkData = this._checkData.filter((oModelData) => oModelData.emp_no === sFirstValue && oModelData.org_name === sSecondValue)
                if(checkData.length>0){
                  oFirstInput.setValueState("Error")
                  oFirstInput.setValueStateText("중복된 데이터가 존재합니다.")
                  oSecondInput.setValueState("Error")
                  oSecondInput.setValueStateText("중복된 데이터가 존재합니다.")
                  
                  sFlag = true;
                }
              }
            } else {
              let aSameData = aModelData.filter((oModelData) => oModelData.emp_no === sFirstValue && oModelData.org_name === sSecondValue)
              if(aSameData.length > 1){            
                oFirstInput.setValueState("Error")
                oFirstInput.setValueStateText("중복된 데이터가 존재합니다.")
                oSecondInput.setValueState("Error")
                oSecondInput.setValueStateText("중복된 데이터가 존재합니다.")
                

                sFlag = true;
              }
            }
          }
        })
                 
        if(sFlag){this.getView().getModel("uiModel").setProperty("/saveable", false)}
        else {this.getView().getModel("uiModel").setProperty("/saveable", true)}
        return sFlag;
      }
    },
    /**
     * 추가된 데이터 확인해서 새로운 것은 create 삭제 혹은 변경은 update 진행
     * @param {Array} aData 
     */
    _dataSubmit: async function(aData){
      const oModel = this.getOwnerComponent().getModel("cm");
      let create = [];
      let update = [];

      aData.forEach(oData=>{
        if(oData.state === "Information"){
          create.push(oData)
        } else if(oData.state === "Error" || oData.state === "Warning"){
          update.push(oData)
        }
      })

      // 생성데이터가 존재할 경우
      if(create.length > 0){
        create.forEach(async(oData)=>{
          // 데이터 순회하며 추가된 컬럼 제거      
          Object.keys(oData).filter(sColumn => sColumn.includes("last_")).forEach((targetColumn)=>{
            delete(oData[targetColumn])
          })          
          delete(oData.state)
          delete(oData.org_name)
          delete(oData.bix_auth)
          if(oData.order_type === "NULL") oData.order_type = ""

          let oListBinding = await oModel.bindList("/org_map_bix", undefined, undefined, undefined, {$$updateGroupId: "batch"})
          oListBinding.create(oData)
        })
      }

      // 업데이트데이터가 존재할 경우
      if(update.length>0){
        // 데이터 순회하며 추가된 컬럼 제거
        update.forEach(async (oData)=>{
          let oListBinding = await oModel.bindContext(`/org_map_bix(emp_no='${oData.emp_no}',org_id='${oData.org_id}')`, undefined, {$$updateGroupId: "batch"})
          let oRequest = await oListBinding.getBoundContext();

          //객체 생성
          let oBatchData={};
          if(oData.emp_no !== oData.last_emp_no) oBatchData["emp_no"] = oData.emp_no
          if(oData.org_name !== oData.last_org_name)  oBatchData["org_id"] = oData.org_id
          if(oData.order_type !== oData.last_order_type)  oBatchData["order_type"] = oData.order_type
          if(oData.end_date !== oData.last_end_date)  oBatchData["end_date"] = oData.end_date          
          if(oData.delete_yn !== oData.last_delete_yn)  oBatchData["delete_yn"] = oData.delete_yn
          
          Object.keys(oBatchData).forEach((sUpdateColumn)=>{
            oRequest.setProperty(sUpdateColumn, oBatchData[sUpdateColumn])
          })
          
        })
      }
      // submitBatch 실행 이전의 에러 메시지 개수
      let iBeforError = this.getView().getModel("messageModel").getData().length;
      await oModel.submitBatch("batch").then(async (oEvent)=>{
        let aMessageData = this.getView().getModel("messageModel").getData()
        let iAfterError = aMessageData.length;

        if(iBeforError === iAfterError){
          this.getView().getModel("uiModel").setProperty("/edit", false)
          await this._Search();        
          MessageToast.show("저장에 성공하였습니다.");
        } else {
          //system 에서 보낸 에러 메시지 메지시 토스트
          let sErrorMessage = aMessageData[iAfterError - 1].message;
          MessageToast.show(sErrorMessage);
          Messaging.removeAllMessages();
        }
        
      }).catch((oError) => {
          MessageToast.show("저장에 실패하였습니다.");
          console.error(oError)
      })
    },

    /**
     * @param {*} oEvent 
     * @param {String} sFlag // add : 행추가? delete : 삭제
     */
    onOverToolbarPress: async function(oEvent, sFlag){
      let oModel = this.getView().getModel("orgAcessibleModel")
      //유효성 검사
      await this._checkValue(oEvent, 'update');

      if(sFlag === "add"){
        let dThisDate = new Date()
        let dNextDate = new Date(dThisDate.getFullYear(), dThisDate.getMonth(), dThisDate.getDate()+1)
        let aData = oModel.getProperty("/")
        
        aData.unshift({
          emp_no : "",
          last_emp_no : "",
          org_name : "",
          last_org_name : "",
          order_type : "",
          last_order_type : "",
          primary_status : "",
          str_date : `${dThisDate.getFullYear()}${String(dThisDate.getMonth()+1).padStart(2,'0')}${String(dThisDate.getDate()).padStart(2,'0')}`,
          last_end_date : `${dNextDate.getFullYear()}${String(dNextDate.getMonth()+1).padStart(2,'0')}${String(dNextDate.getDate()).padStart(2,'0')}`,          
          end_date : `${dNextDate.getFullYear()}${String(dNextDate.getMonth()+1).padStart(2,'0')}${String(dNextDate.getDate()).padStart(2,'0')}`,          
          bix_auth : true,
          last_delete_yn : false,
          delete_yn : false,
          state : "Information", // 상태
          last_state : "Information", // 초기상태 저장
        })

        // Information : 신규 Error : 수정 Warning: 삭제(delete_yn의 값을 바꾸는 것이라 수정으로 편성)
        let count = Number(this.getView().getModel("uiModel").getProperty("/count"))
        count++
        await this.getView().getModel("uiModel").setProperty("/count", count)
        await this._valueStateReset();
        await oModel.setProperty("/", aData);

      } else if(sFlag === "delete"){
        let oTable = this.byId("orgAcessibleTable")
        let oModel = this.getView().getModel("orgAcessibleModel")

        let aSelectedList = oTable.getSelectedIndices();

        if (aSelectedList.length === 0) {
            let bConfirm = await Modules.messageBox('warning', '삭제할 행을 선택해주세요.', '행 삭제 오류');
            if (!bConfirm) return;
        } else if (aSelectedList.length > 0) {
            let i = 0;
            aSelectedList.forEach((iSelectIndex) => {
                if (oModel.getData()[iSelectIndex - i]['state'] === "Information") {
                    oModel.getData().splice(iSelectIndex - i, 1)
                    i++
                } else {
                    if(oModel.getData()[iSelectIndex - i]['delete_yn'] === false){
                      oModel.getData()[iSelectIndex - i]['state'] = "Warning"
                      oModel.getData()[iSelectIndex - i]['delete_yn'] = true
                    }                    
                }

            })
            oTable.clearSelection()//select 해제
            oModel.refresh(true)
            this.getView().getModel("uiModel").setProperty("/count", oModel.getData().length);
        }
      }              
    },    

    onRecover : async function(oEvent){
     let oModel = this.getView().getModel("orgAcessibleModel")
     let oContext = oEvent.getSource().getBindingContext("orgAcessibleModel")

      let oTarget = oContext.getObject()     
      oTarget['delete_yn'] = false
      oTarget['state'] = 'Warning'
       
     oModel.refresh(true)
     await this._changeState(oEvent);
     
    },

    _changeState : function (oEvent){
      let oTarget = oEvent.getSource().getBindingContext("orgAcessibleModel").getObject()     
      let sEditFlag = false          
      if(oTarget["emp_no"] !== oTarget["last_emp_no"]) sEditFlag = true
      if(oTarget["org_name"] !== oTarget["last_org_name"]) sEditFlag = true               
      if(oTarget["end_date"] !== oTarget["last_end_date"]) sEditFlag = true        
      if(oTarget["delete_yn"] !== oTarget["last_delete_yn"]) sEditFlag = true

      if(sEditFlag){
        if(oTarget['last_state']!=='Information' && oTarget['state']!=='Warning' ){ // 신규 생성일때는 수정상태로 바뀌지 않음.
          oTarget['state'] = 'Error' // 수정 상태
        } else if(oTarget['state']==='Warning' && oTarget['delete_yn']===false ){
          oTarget['state'] = 'Error' // 수정 상태
        }
      } else {
        oTarget['state'] = oTarget['last_state']
      }

      this.getView().getModel("orgAcessibleModel").refresh(true)
    },

    onChangeState: function(oEvent){
      let sValue = oEvent.getSource().getValue()
      let sDateValue = sValue.replaceAll("-","")
      let dDateValue = new Date(sDateValue.substring(0,4),sDateValue.substring(4,6)-1,sDateValue.substring(6,8))    
      let dMaxDate = new Date(9999,11,31)
      if(dDateValue > dMaxDate){dDateValue = dMaxDate}
      let sChangeValue = `${dDateValue.getFullYear()}${String(dDateValue.getMonth()+1).padStart(2,"0")}${String(dDateValue.getDate()).padStart(2,"0")}`
      oEvent.getSource().setValue(sChangeValue)

      this._changeState(oEvent);
    },

    onResetData: function (oEvent) {
      let oContext = oEvent.getSource().getBindingContext("orgAcessibleModel")
      let oModel = this.getView().getModel("orgAcessibleModel")
      let oTarget = oContext.getObject()
      Object.keys(oTarget).filter(sColumn => sColumn.includes("last_")).forEach((targetColumn)=>{
        let sChangeTargetColumn = targetColumn.replace("last_","")
        oTarget[sChangeTargetColumn] = oTarget[targetColumn]
      })  

      oModel.refresh(true);

   },

   onDatePicker: function (oEvent, sFlag){
    if(sFlag === 'open'){
      let dToday = new Date()
      let dMinDay = new Date(dToday.getFullYear(),dToday.getMonth(),dToday.getDate()+1)
      oEvent.getSource().setMinDate(dMinDay)
    } else {
      oEvent.getSource().setMinDate(null)
    }
    
   }
    

  });
});