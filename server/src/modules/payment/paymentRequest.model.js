/**
 * Payment links the team sends to a customer (urbannook.in/pay/<code>).
 * Collection `paymentrequests`, shared with urbannook-admin, which creates them
 * (server/models/paymentRequest.model.js there). When the customer pays, a normal
 * order is made in `orders`; the link only points to it (`orderId`), so whether it
 * is paid is always read from that order.
 */
import mongoose from "mongoose";

const paymentRequestSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    customerName: { type: String, required: true },
    contactNumber: { type: String, required: true },
    // Lines built by the admin: { productId, productSnapshot }.
    items: { type: [mongoose.Schema.Types.Mixed], default: [] },
    amount: { type: Number, required: true }, // order total, rupees
    paymentMethod: { type: String, enum: ["PREPAID", "COD"], default: "PREPAID" },
    status: { type: String, enum: ["PENDING", "CANCELLED"], default: "PENDING" },
    expiresAt: { type: Date, required: true },
    createdBy: { type: String },
    // The customer's cart when Pay was pressed: the team's lines as edited, plus what was added
    // (`items` stays as the team made it; offers can split or add order lines).
    cartKey: String,
    cart: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    orderId: { type: String },
  },
  { timestamps: true },
);

export default mongoose.models.PaymentRequest || mongoose.model("PaymentRequest", paymentRequestSchema);
