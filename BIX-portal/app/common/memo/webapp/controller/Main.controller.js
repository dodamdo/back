sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/core/EventBus",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator",
  "bix/common/library/control/Modules",
  'sap/ui/core/Component',
], (Controller, EventBus, JSONModel, MessageToast, Filter, FilterOperator, Module, Component) => {
  "use strict";

  return Controller.extend("bix.common.memo.controller.Main", {
    _oEventBus: EventBus.getInstance(),
    onInit() {
      const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteMain");
      myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
    },

    onMyRoutePatternMatched() {
      this.setModel();
      //로그인 정보저장
      this.oUserModel = Component.getOwnerComponentFor(this.getOwnerComponent())?.getModel("main_userModel");

    },

    //기본 모델저장
    setModel: async function () {
      this.getView().setModel(new JSONModel({ mode: "list", hasChange: false }), "uiModel");
      this.getView().setModel(new JSONModel({ title: "", description: "" }), "memoModel");
    },

    //richTextEditor 플러그인 추가하기 
    onBeforeEditorInit: function (oEvent) {
      let oRTE = (oEvent.getSource());
      oRTE.setBusy(false);

      let oConfig = oEvent.getParameters()["configuration"];

      // 플러그인 추가
      oConfig.plugins.push("code", "image", "media", "emoticons", "fullscreen");

      // 툴바 순서 설정
      oConfig.toolbar = "fontsize forecolor backcolor | " + oConfig.toolbar;
      oConfig.toolbar += " | code table fullscreen";

      oConfig.toolbar_mode = 'wrap';


      // image 버튼에 File Picker 추가
      oConfig.file_picker_types = "image media";
      oConfig.file_picker_callback = (cb, value, meta) => {
        const input = document.createElement("input");
        input.setAttribute("type", "file");
        input.setAttribute("accept", "image/*");

        input.addEventListener("change", (e) => {
          const file = e.target.files[0];

          const reader = new FileReader();
          reader.addEventListener("load", () => {
            const id = "blobid" + (new Date()).getTime();
            const blobCache = tinymce.activeEditor.editorUpload.blobCache;
            const base64 = reader.result.split(",")[1];
            const blobInfo = blobCache.create(id, file, base64);
            blobCache.add(blobInfo);

            cb(blobInfo.blobUri(), { title: file.name });
          });

          reader.readAsDataURL(file);
        });

        input.click();
      };

      // 기본 폰트 설정
      oConfig.content_style = "body {font-family:Montserrat,sans-serif; font-size:16px }";

      // Eidtor에서 동영상 재생 가능
      oConfig.media_live_embeds = true;
    },




    //목록
    onList: async function () {

      const isConfirm = await this.checkHasPending();

      if (!isConfirm) {
        return;
      }

      this.getView().getModel("uiModel").setProperty("/mode", "list")
    },

    //생성
    onCreate: function () {
      this.getView().getModel("memoModel").setProperty("/title", "");
      this.getView().getModel("memoModel").setProperty("/description", "");
      // this.byId("titleInput").setValue();
      // this.byId("rte").setValue();
      this.getView().getModel("uiModel").setProperty("/mode", "create")
    },

    //저장
    onSave: async function () {
      let isConfirm = await Module.messageBoxConfirm('information', '작성된 메모를 저장하시겠습니까?', '메모 작성');
      if (!isConfirm) return;
      let oModel = this.getOwnerComponent().getModel()
      const sTitle = this.byId("titleInput").getValue();
      let content = this.byId("rte").getNativeApi().getContent();
      const images = this.byId("rte").getNativeApi().editorUpload.blobCache.blobInfos;
      for (let id in images) {
        const blobInfo = images[id];
        const blobUri = blobInfo.blobUri();

        const dataUrl = `data:${blobInfo.blob().type};base64,${blobInfo.base64()}`;
        content = content.replace(new RegExp(blobUri, "g"), dataUrl)
      }

      const oPayload = {
        title: sTitle,
        description: content
      }

      try {
        const oBinding = oModel.bindList("/Memo");
        const oContext = oBinding.create(oPayload)
        await oContext.created();
        MessageToast.show("저장에 성공하였습니다. ")
        this.setModel();

      } catch (error) {
        console.error(error)
      }


      this.ListRefresh();

      this.getView().getModel("uiModel").setProperty("/mode", "list")
    },

    //수정
    onEdit: async function () {
      let isConfirm = await Module.messageBoxConfirm('information', '작성된 메모를 저장하시겠습니까?', '메모 작성');
      if (!isConfirm) return;
      let oModel = this.getOwnerComponent().getModel();
      const sTitle = this.byId("titleInput").getValue();

      const oContext = this._oSelectedCtx;


      let content = this.byId("rte").getNativeApi().getContent();
      const images = this.byId("rte").getNativeApi().editorUpload.blobCache.blobInfos;
      for (let id in images) {
        const blobInfo = images[id];
        const blobUri = blobInfo.blobUri();

        const dataUrl = `data:${blobInfo.blob().type};base64,${blobInfo.base64()}`;
        content = content.replace(new RegExp(blobUri, "g"), dataUrl)
      }



      oContext.setProperty("title", sTitle)
      oContext.setProperty("description", content)

      try {
        await oModel.submitBatch("memoGroup");
        MessageToast.show("수정에 성공하였습니다.")
      } catch (error) {
        console.error(error)
      }

      this.ListRefresh();


      this.getView().getModel("uiModel").setProperty("/mode", "list")
    },

    //삭제
    onDelete: async function () {
      let isConfirm = await Module.messageBoxConfirm('information', '작성된 메모를 삭제하시겠습니까?', '메모 삭제');
      if (!isConfirm) {
        return;
      }

      let oModel = this.getOwnerComponent().getModel();
      const oContext = this._oSelectedCtx;

      try {
        oContext.delete("memoGroup");
        await oModel.submitBatch("memoGroup");
        MessageToast.show("삭제에 성공하였습니다.")
      } catch (error) {
        console.error(error)
      }
      this.ListRefresh();

      this.getView().getModel("uiModel").setProperty("/mode", "list")
    },

    //검색
    onSearch: async function (oEvent) {
      
      const isConfirm = await this.checkHasPending();

      if (!isConfirm) {
        return;
      }

      let sSearch = oEvent.getParameter("query");
      let oList = this.byId("memoList");
      let oBinding = oList.getBinding("items");

      if (sSearch) {
        let oFilter =
          new Filter({
            filters: [
              new Filter({path:"title", operator:FilterOperator.Contains, value1:sSearch, caseSensitive: false}),
              new Filter({path:"description", operator:FilterOperator.Contains, value1:sSearch, caseSensitive: false})
            ],
            and: false
          });
        oBinding.filter([oFilter]);
      } else {
        oBinding.filter([]);
      }

      this.getView().getModel("uiModel").setProperty("/mode", "list")
    },

    //수정화면이동
    onSetEdit: function () {
      this.getView().getModel("uiModel").setProperty("/mode", "edit")
    },

    //선택 세부사항
    onDetail: function (oEvent) {
      this.getView().getModel("uiModel").setProperty("/mode", "detail")

      const oItem = oEvent.getSource();
      const oContext = oItem.getBindingContext();
      const oData = oContext.getObject();

      this.getView().getModel("memoModel").setProperty("/title", oData.title)
      this.getView().getModel("memoModel").setProperty("/description", oData.description)

      // this.byId("titleInput").setValue(oData.title);
      // this.byId("rte").setValue(oData.description);


      this._oSelectedCtx = oContext
    },

    //생성,수정,삭제 시 리스트 refresh
    ListRefresh: function () {
      const oList = this.byId("memoList");
      const oBinding = oList.getBinding("items");
      oBinding.refresh()
    },

    onCancel: async function () {
      const sMode = this.getView().getModel("uiModel").getProperty("/mode")

      const isConfirm = await this.checkHasPending();

      if (!isConfirm) {
        return;
      }


      if (sMode === "edit") {
        this.getView().getModel("uiModel").setProperty("/mode", "detail")
      } else {

        this.getView().getModel("uiModel").setProperty("/mode", "list")
      }

    },
    checkHasPending: async function () {
      const sMode = this.getView().getModel("uiModel").getProperty("/mode")
      const sTitle = this.byId("titleInput").getValue();
      const sContent = this.byId("rte").getValue();
      let isConfirm = true


      if (sTitle || sContent) {
        if (sMode === "create" || sMode === "edit") {
          isConfirm = await Module.messageBoxConfirm('warning', '메모 작성을 취소하시겠습니까?\n작성된 내용은 저장되지 않습니다.', '메모 작성 취소');
        }
      }

      return isConfirm
    },


    //메모 종료
    onExit: async function () {

      const isConfirm = await this.checkHasPending();

      if (!isConfirm) {
        return;
      }

      this.getView().getModel("uiModel").setProperty("/mode", "list")

      this._oEventBus.publish("splitter", "memo");
    }


  });
});