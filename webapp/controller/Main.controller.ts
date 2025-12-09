import Base from "./Base.controller";
import MessageToast from "sap/m/MessageToast";
import UIComponent from "sap/ui/core/UIComponent";
import JSONModel from "sap/ui/model/json/JSONModel";

/**
 * @namespace base.controller
 */
export default class Main extends Base {
  // #region Hàm khởi tạo
  public override onInit(): void {
    const model = new JSONModel(sap.ui.require.toUrl("base/localService/mockdata/menu.json"));

    this.setModel(model);
  }
  // #endregion

  // #region Lấy dữ liệu item được bấm, cập nhật tiêu đề Header, và điều hướng sang route tương ứng
  public onGridItemPress(event: any): void {
    const item = event.getSource();
    const context = item?.getBindingContext();
    const data = context?.getObject();

    if (!data) {
      console.warn("Không lấy được dữ liệu item: ", item);

      return;
    }

    const router = UIComponent.getRouterFor(this);

    if (data.route) {
      router.navTo(data.route);
    } else {
      MessageToast.show("Chưa gán route cho item này!");
    }
  }
  // #endregion
}
