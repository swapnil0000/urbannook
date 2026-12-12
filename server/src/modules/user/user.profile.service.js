import User from "./user.model.js";
import { isPlaceholderEmail } from "./placeholderEmail.js";
import { validateUserInput } from "../../shared/utils/ValidateRes.js";
import { ValidationError } from "../../shared/utils/errors.js";

/**
 * Name we generate for a WhatsApp-only account, e.g. "User 8507". Real names
 * never look like this, so it is safe to treat as a placeholder.
 */
const PLACEHOLDER_NAME = /^User \d{4}$/;

/**
 * Fills in a user's real name, email and mobile from what they typed at
 * checkout.
 *
 * WhatsApp login gives us a verified phone and nothing else, so those
 * accounts start with a placeholder email and a "User 8507" style name.
 * Checkout is the first place the customer tells us who they actually are —
 * without this, their profile, invoices and order mail keep showing the
 * placeholder forever.
 *
 * Only placeholders are overwritten. A user who already has a real email or
 * name keeps it; checkout is not allowed to quietly rewrite an identity.
 *
 * Never throws: an order must not fail because a profile update did not fit.
 *
 * @returns {Promise<{updated: string[], skipped?: string}>}
 */
const backfillUserProfileFromCheckout = async ({
  userId,
  email,
  name,
  mobile,
}) => {
  try {
    if (!userId) return { updated: [] };

    const user = await User.findOne({ userId });
    if (!user) return { updated: [] };

    const updates = {};

    const cleanEmail = typeof email === "string" ? email.toLowerCase().trim() : "";
    if (cleanEmail && cleanEmail.includes("@") && isPlaceholderEmail(user.email)) {
      // Another account may already own this address — usually the same person
      // who signed up with Google earlier. Merging the two is a separate job
      // (orders, cart, wishlist and addresses all have to move), so for now we
      // leave both alone and record it.
      const clash = await User.findOne({
        email: cleanEmail,
        userId: { $ne: userId },
      })
        .select("userId")
        .lean();

      if (clash) {
        console.warn(
          `[PROFILE BACKFILL] ${cleanEmail} already belongs to userId ${clash.userId}; leaving ${userId} on its placeholder`,
        );
        return { updated: [], skipped: "EMAIL_BELONGS_TO_ANOTHER_ACCOUNT" };
      }

      updates.email = cleanEmail;
    }

    const cleanName = typeof name === "string" ? name.trim() : "";
    if (cleanName && (!user.name || PLACEHOLDER_NAME.test(user.name))) {
      updates.name = cleanName;
    }

    const cleanMobile = String(mobile ?? "").replace(/\D/g, "").slice(-10);
    if (cleanMobile.length === 10 && !user.mobileNumber) {
      updates.mobileNumber = Number(cleanMobile);
    }

    if (Object.keys(updates).length === 0) return { updated: [] };

    await User.updateOne({ userId }, { $set: updates });

    const fields = Object.keys(updates);
    console.log(
      `[PROFILE BACKFILL] userId ${userId} filled from checkout: ${fields.join(", ")}`,
    );

    return { updated: fields };
  } catch (error) {
    // Checkout is more important than a tidy profile
    console.error("[PROFILE BACKFILL] Failed:", error.message);
    return { updated: [] };
  }
};

/**
 * Updates the signed-in customer's own profile (email, name, mobileNumber,
 * pinCode; only the fields given). Used by v1 PATCH /user/profile/update and
 * v2 PATCH /api/v2/me/profile. Throws ValidationError (400) for no fields or
 * bad input. Returns the service result shape { statusCode, message, data, success }:
 * data is null when nothing changed, else the four saved fields.
 */
const updateProfileService = async ({ userId, email, name, mobileNumber, pinCode }) => {
  if (
    name === undefined &&
    mobileNumber == undefined &&
    email === undefined &&
    pinCode === undefined
  ) {
    throw new ValidationError("No fields provided for update");
  }

  const validate = validateUserInput({ name, mobileNumber, pinCode });
  if (!validate.success) {
    throw new ValidationError(validate.message, validate.data);
  }

  const updateFields = {};
  if (email !== undefined) updateFields.email = email;
  if (name !== undefined) updateFields.name = name;
  if (mobileNumber !== undefined) {
    // Handle null for clearing mobile number, otherwise convert to number
    updateFields.mobileNumber = mobileNumber === null ? null : Number(mobileNumber);
  }
  if (pinCode !== undefined) {
    // Handle null for clearing pin code
    updateFields.pinCode = pinCode === null ? null : pinCode;
  }

  const updatedUser = await User.findOneAndUpdate(
    {
      userId,
      $or: [
        email !== undefined ? { email: { $ne: email } } : null,
        name != undefined ? { name: { $ne: name } } : null,
        mobileNumber != undefined
          ? { mobileNumber: { $ne: mobileNumber === null ? null : Number(mobileNumber) } }
          : null,
        pinCode != undefined ? { pinCode: { $ne: pinCode === null ? null : pinCode } } : null,
      ].filter(Boolean),
    },
    { $set: updateFields },
    { new: true },
  );

  if (!updatedUser) {
    return { statusCode: 200, message: "No changes done. Same values already saved.", data: null, success: true };
  }
  return {
    statusCode: 200,
    message: "Profile updated successfully",
    data: {
      email: updatedUser.email,
      name: updatedUser.name,
      mobileNumber: updatedUser.mobileNumber,
      pinCode: updatedUser.pinCode,
    },
    success: true,
  };
};

export { backfillUserProfileFromCheckout, updateProfileService, PLACEHOLDER_NAME };
