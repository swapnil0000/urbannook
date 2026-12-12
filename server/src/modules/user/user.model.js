import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import env from "../../shared/config/envConfigSetup.js";
const userSchema = mongoose.Schema(
  {
    userId: {
      type: String,
      required: [true, "userId is required"],
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "userEmail is required"],
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: false,
      default: null,
    },
    mobileNumber: {
      type: Number,
      required: false,
      default: null,
    },
    // Set ONLY by the WhatsApp login flow, which proves the person controls this
    // number. mobileNumber above can be typed into a profile unverified, so
    // anything that needs a proven number (coupon-code reveal) must check this.
    verifiedMobile: {
      type: Number,
      default: null,
    },
    googleId: {
      type: String,
      sparse: true,
      unique: true,
    },
    pinCode: {
      type: String,
    },
    verificationOtp: {
      type: Number,
    },
    verificationOtpExpiresAt: {
      type: Date,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isSuspended: {
      type: Boolean,
      default: false,
    },
    userRefreshToken: String,
    // WebAuthn / passkeys — one entry per registered authenticator (Face ID,
    // fingerprint, Windows Hello, security key, etc.)
    passkeys: {
      type: [
        {
          credentialID: { type: String, required: true }, // base64url credential id
          publicKey: { type: String, required: true }, // base64url-encoded COSE public key
          counter: { type: Number, default: 0 },
          transports: { type: [String], default: [] },
          deviceName: { type: String, default: "Passkey" },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    // Transient WebAuthn challenge, held between the options and verify steps
    currentChallenge: {
      type: String,
    },
    role: {
      type: String,
      enum: ["USER"],
      default: "USER",
    },
  },
  {
    timestamps: true,
  },
);
userSchema.index({ userId: 1 });
userSchema.index({ email: 1 });
userSchema.index({ mobileNumber: 1 }, { sparse: true });
userSchema.index({ "passkeys.credentialID": 1 }, { sparse: true });
// googleId index is already defined in schema with unique: true, sparse: true
userSchema.index({ verificationOtp: 1 });
userSchema.index(
  { verificationOtpExpiresAt: 1 },
  {
    expireAfterSeconds: 0,
    partialFilterExpression: { verificationOtpExpiresAt: { $exists: true } },
  },
);
userSchema.pre("save", async function (next) {
  if (!this.isModified("password") || this.password === null) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.passCheck = async function (password) {
  if (this.password === null) {
    return false;
  }
  return await bcrypt.compare(password, this.password);
};

userSchema.methods.genAccessToken = function () {
  if (!env.USER_ACCESS_TOKEN_SECRET) {
    throw new Error("USER_ACCESS_TOKEN_SECRET is missing in .env file");
  }
  return jwt.sign(
    {
      userId: this.userId,
      userEmail: this.email,
      userName: this.name,
      userRole: this.role,
    },
    env.USER_ACCESS_TOKEN_SECRET,
    {
      expiresIn: "1d",
    },
  );
};

userSchema.methods.genRefreshToken = function () {
  return jwt.sign(
    {
      _id: this._id,
    },
    env.REFRESH_TOKEN_SECRET,
    {
      expiresIn: "10d",
    },
  );
};

// here we didn't use arrow fun because it doesn't have ref to this
// means it doesn't know the context to which we are ref directly
const User = mongoose.model("User", userSchema);
export default User;
