export type PaymentMethod = {
  id: string;       // <-- change from methodId to id
  name: string;
  active: boolean;
  requires: string[];
  icon: any;
};

export const paymentMethods: PaymentMethod[] = [
  { id: "momo", active: true, name: "MoMo", requires: ["amount", "momoNumber", "telephoneNumber"], icon: require("../assets/icons/momo.png") },
  { id: "unayo", active: true, name: "Unayo", requires: ["voucher", "pin", "amount"], icon: require("../assets/icons/unayo.png") },
  { id: "epocket", active: true, name: "ePocket", requires: ["voucher", "pin", "amount"], icon: require("../assets/icons/epocket.jpg") },
  { id: "emali", active: false, name: "e-Mali", requires: ["amount"], icon: require("../assets/icons/emali.jpg") },
];
