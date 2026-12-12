import { validateUpdateUserAddress } from "../../shared/utils/ValidateRes.js";
import UserAddress from "./userAddress.model.js";
import { v7 as uuidv7 } from "uuid";
import Address from "./address.new.model.js";
import axios from "axios";
import env from "../../shared/config/envConfigSetup.js";
import {
  ValidationError,
  NotFoundError,
  AuthenticationError,
} from "../../shared/utils/errors.js";

const getSearchSuggestionsService = async ({ userId, userSearchInput }) => {
  if (!userId) {
    throw new AuthenticationError("Unauthorized");
  }

  if (!userSearchInput) {
    throw new ValidationError("userSearchInput are required");
  }

  const inputSearchAutoCompleteRes = await axios.get(
    env.OLA_MAP_AUTO_COMPLETE_URL,
    {
      params: {
        input: userSearchInput,
        api_key: env.OLA_MAP_API_KEY,
      },
      headers: {
        "X-Request-Id": "urbannook-request",
        Accept: "application/json",
      },
    },
  );

  const predictions = inputSearchAutoCompleteRes?.data?.predictions || [];

  if (predictions.length === 0) {
    throw new NotFoundError("No addresses found for these coordinates");
  }

  return {
    statusCode: 200,
    message: "addresses found for these coordinates",
    data: predictions,
    success: true,
  };
};

const getAddressSuggestionsService = async ({ userId, lat, long }) => {
  if (!userId) {
    throw new AuthenticationError("Unauthorized");
  }

  if (!lat || !long) {
    throw new ValidationError("Coordinates are required");
  }

  const mapReverseGeoLocationApiRes = await axios.get(
    env.OLA_MAP_ADDRESS_SUGGESTION_URL,
    {
      params: {
        latlng: `${lat},${long}`,
        api_key: env.OLA_MAP_API_KEY,
      },
      headers: {
        "X-Request-Id": "urbannook-request",
        Accept: "application/json",
      },
    },
  );

  const results = mapReverseGeoLocationApiRes?.data?.results || [];

  if (results.length === 0) {
    throw new NotFoundError("No addresses found for these coordinates");
  }

  const addressSuggestions = results.map((res) => {
    const details = {
      city: "",
      state: "",
      pinCode: "",
      locality: "",
    };

    if (res.address_components) {
      res.address_components.forEach((comp) => {
        if (comp.types.includes("administrative_area_level_1")) {
          details.state = comp.long_name || comp.short_name;
        } else if (
          comp.types.includes("locality") ||
          comp.types.includes("administrative_area_level_2")
        ) {
          details.city = comp.long_name || comp.short_name;
        } else if (
          comp.types.includes("sublocality") ||
          comp.types.includes("neighborhood")
        ) {
          details.locality = comp.long_name || comp.short_name;
        } else if (comp.types.includes("postal_code")) {
          details.pinCode = comp.long_name || comp.short_name;
        }
      });
    }

    return {
      placeId: res.place_id,
      formattedAddress: res.formatted_address,
      name: res.name,
      city: details.city,
      state: details.state,
      pinCode: details.pinCode,
      locality: details.locality,
    };
  });

  return {
    statusCode: 200,
    message: "Suggestions fetched successfully",
    data: addressSuggestions,
    success: true,
  };
};

const createAddressService = async ({
  userId,
  lat,
  long,
  placeId,
  formattedAddress,
  city,
  state,
  pinCode,
  landmark,
  flatOrFloorNumber,
  addressType,
  isDefault,
  // v2 fields
  buildingName,
  street,
  floor,
  tower,
  fullName,
  mobileNumber,
}) => {
  if (!userId) {
    throw new AuthenticationError("Unauthorized");
  }

  // placeId is optional — manual form submissions send "N/A" or nothing
  const resolvedPlaceId = placeId || "N/A";

  if (!formattedAddress) {
    throw new ValidationError("Address details are required");
  }

  let userAddress = await UserAddress.findOne({ userId });
  if (!userAddress) {
    userAddress = await UserAddress.create({ userId, addresses: [] });
  }

  if (userAddress.addresses.length >= 5) {
    throw new ValidationError("Maximum 5 addresses allowed");
  }

  const numLat = Number(lat);
  const numLong = Number(long);
  const hasRealCoords = numLat !== 0 || numLong !== 0;
  const normalizedFlat = flatOrFloorNumber?.trim() || "";
  const normalizedLandmark = landmark?.trim() || "";

  // --- DUPLICATE CHECK LOGIC ---
  const userAddressIds = userAddress?.addresses || [];

  // Escape formattedAddress for safe regex use (prevents ReDoS on special chars)
  const escapedFormatted = formattedAddress.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // Step 1: Check if the CURRENT USER already has an address at this location
  // We split this into two queries because MongoDB doesn't allow $near inside $or
  let existingUserAddress = await Address.findOne({
    addressId: { $in: userAddressIds },
    $or: [
      { placeId: { $ne: "N/A", $eq: resolvedPlaceId } },
      { formattedAddress: { $regex: new RegExp(`^${escapedFormatted}$`, "i") } },
    ],
  });

  if (!existingUserAddress && hasRealCoords) {
    existingUserAddress = await Address.findOne({
      addressId: { $in: userAddressIds },
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: [numLong, numLat] },
          $maxDistance: 10,
        },
      },
    });
  }

  if (existingUserAddress) {
    // Build updated deliveryAddressFull from the incoming fields
    const updatedDeliveryFull = [
      String(buildingName ?? "").trim(),
      String(street       ?? "").trim(),
      String(floor        ?? "").trim(),
      String(tower        ?? "").trim(),
      String(landmark     ?? "").trim() ? `Near ${String(landmark ?? "").trim()}` : "",
      String(city         ?? "").trim(),
      String(state        ?? "").trim(),
      String(pinCode      ?? "").trim(),
    ].filter(Boolean).join(", ");

    await Address.updateOne(
      { addressId: existingUserAddress.addressId },
      {
        $set: {
          location: { type: "Point", coordinates: [numLong, numLat] },
          placeId: resolvedPlaceId,
          formattedAddress,
          city,
          state,
          pinCode: Number(pinCode),
          landmark: normalizedLandmark,
          flatOrFloorNumber: normalizedFlat,
          addressType: addressType || "Home",
          ...(buildingName  !== undefined && { buildingName:  String(buildingName  ?? "").trim() }),
          ...(street        !== undefined && { street:        String(street        ?? "").trim() }),
          ...(floor         !== undefined && { floor:         String(floor         ?? "").trim() }),
          ...(tower         !== undefined && { tower:         String(tower         ?? "").trim() }),
          ...(fullName      !== undefined && { fullName:      String(fullName      ?? "").trim() }),
          ...(mobileNumber  !== undefined && { mobileNumber:  String(mobileNumber  ?? "").trim() }),
          ...(updatedDeliveryFull         && { deliveryAddressFull: updatedDeliveryFull }),
        },
      }
    );

    return {
      statusCode: 200,
      data: { addressId: existingUserAddress.addressId },
      message: "Address already in your saved list",
      success: true,
    };
  }

  // Step 2: Sibling Case - Check if ANY address in DB matches location AND flat/landmark exactly
  let siblingAddress = await Address.findOne({
    $and: [
      {
        $or: [
          { placeId: { $ne: "N/A", $eq: resolvedPlaceId } },
          { formattedAddress: { $regex: new RegExp(`^${escapedFormatted}$`, "i") } },
        ],
      },
      { flatOrFloorNumber: normalizedFlat },
      { landmark: normalizedLandmark },
    ],
  });

  if (!siblingAddress && hasRealCoords) {
    siblingAddress = await Address.findOne({
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: [numLong, numLat] },
          $maxDistance: 10,
        },
      },
      flatOrFloorNumber: normalizedFlat,
      landmark: normalizedLandmark,
    });
  }

  if (siblingAddress) {
    // Link the existing sibling address to this user
    await UserAddress.updateOne(
      { userId },
      { $addToSet: { addresses: siblingAddress.addressId } }
    );

    return {
      statusCode: 200,
      data: { addressId: siblingAddress.addressId },
      message: "Address selected from saved locations",
      success: true,
    };
  }

  const cleanBuilding  = String(buildingName  ?? "").trim();
  const cleanStreet    = String(street        ?? "").trim();
  const cleanFloor     = String(floor         ?? "").trim();
  const cleanTower     = String(tower         ?? "").trim();
  const cleanLandmark  = String(landmark      ?? "").trim();
  const cleanCity      = String(city          ?? "").trim();
  const cleanState     = String(state         ?? "").trim();
  const cleanPin       = String(pinCode       ?? "").trim();
  const cleanFullName  = String(fullName      ?? "").trim();
  const cleanMobile    = String(mobileNumber  ?? "").trim();

  // Canonical delivery string — use this for ShipMozo / Shiprocket
  // pinCode is always the Number field; this string is human-readable fallback only
  const deliveryAddressFull = [
    cleanBuilding,
    cleanStreet,
    cleanFloor,
    cleanTower,
    cleanLandmark ? `Near ${cleanLandmark}` : "",
    cleanCity,
    cleanState,
    cleanPin,
  ].filter(Boolean).join(", ");

  const addressToSave = {
    addressId: uuidv7(),
    location: { type: "Point", coordinates: [numLong, numLat] },
    placeId: resolvedPlaceId,
    formattedAddress,
    addressType: addressType || "Home",
    landmark: cleanLandmark,
    flatOrFloorNumber,
    isDefault: Boolean(isDefault),
    city: cleanCity,
    state: cleanState,
    pinCode: Number(pinCode),
    buildingName: cleanBuilding,
    street: cleanStreet,
    floor: cleanFloor,
    tower: cleanTower,
    fullName: cleanFullName,
    mobileNumber: cleanMobile,
    deliveryAddressFull,
  };

  const newAddress = await Address.create(addressToSave);

  // Link new address to the user
  await UserAddress.updateOne(
    { userId },
    { $addToSet: { addresses: newAddress.addressId } },
  );

  return {
    statusCode: 201,
    data: { addressId: newAddress.addressId },
    message: "Address saved successfully",
    success: true,
  };
};

const updatedAddressService = async ({
  userId,
  lat,
  long,
  city,
  state,
  pinCode,
  formattedAddress,
  addressId,
  placeId,
  landmark,           
  flatOrFloorNumber,  
}) => {
  if (!userId) {
    throw new AuthenticationError("Unauthorized");
  }

  const validateNewAddress = validateUpdateUserAddress({
    lat,
    long,
    city,
    state,
    pinCode,
    formattedAddress,
    addressId,
    placeId,
  });

  if (!validateNewAddress.success) {
    throw new ValidationError(
      validateNewAddress.message,
      validateNewAddress.data,
    );
  }

  let userAddress = await UserAddress.findOne({ userId, addresses: addressId });

  if (!userAddress) {
    throw new NotFoundError("Address not found for this user");
  }

  const updated = await Address.findOneAndUpdate(
    { addressId },
    {
      $set: {
        location: {
          type: "Point",
          coordinates: [Number(long), Number(lat)],
        },
        city,
        state,
        pinCode,
        formattedAddress,
        landmark,            // Update mein add kiya
        flatOrFloorNumber,    // Update mein add kiya
      },
    },
    {
      new: true,
      lean: true,
    },
  );

  if (!updated) {
    throw new NotFoundError("Address not found");
  }

  return {
    statusCode: 200,
    message: "Address updated successfully",
    data: {
      addressId: updated.addressId,
    },
    success: true,
  };
};

const getSavedAddressService = async ({ userId }) => {
  if (!userId) {
    throw new AuthenticationError("Unauthorized");
  }

  // user - address mappings with address id - uuid v7
  const userSavedAddressIds = await UserAddress.findOne({ userId });
  const extractingAddressFromAddressIds = await Address.find(
    {
      addressId: userSavedAddressIds?.addresses,
    },
    {
      formattedAddress: 1,
      addressType: 1,
      flatOrFloorNumber: 1,
      city: 1,
      state: 1,
      pinCode: 1,
      landmark: 1,
      addressId: 1,
      location: 1,
      deliveryAddressFull: 1,
      buildingName: 1,
      street: 1,
      floor: 1,
      tower: 1,
      fullName: 1,
      mobileNumber: 1,
      placeId: 1,
      _id: 0,
    },
  ).lean();

  const foundAddressMap = new Map(
    extractingAddressFromAddressIds.map((addr) => [addr.addressId, addr])
  );

  // Detect orphaned IDs (IDs in UserAddress but not in Address collection)
  const orphanedIds = (userSavedAddressIds?.addresses || []).filter(
    (id) => !foundAddressMap.has(id)
  );

  // If orphaned IDs detected, clean them up
  if (orphanedIds.length > 0) {
    console.log(
      `[WARN] Orphaned address IDs detected for userId: ${userId}, orphaned IDs: ${orphanedIds.join(", ")}`
    );

    // Remove orphaned IDs from UserAddress
    await UserAddress.updateOne(
      { userId },
      { $pull: { addresses: { $in: orphanedIds } } }
    );
  }

  // Return only valid addresses (filter out orphaned IDs)
  const validAddressIds = (userSavedAddressIds?.addresses || []).filter((id) =>
    foundAddressMap.has(id)
  );

  return {
    statusCode: 200,
    message: "Saved Address Ids",
    data: {
      extractingAddressFromAddressIds,
      addressId: validAddressIds,
    },
    success: true,
  };
};

const deleteSavedAddressService = async ({ userId, addressId }) => {
  if (!userId) {
    throw new AuthenticationError("Unauthorized");
  }

  // REVERSE ORDER: Remove from UserAddress FIRST
  await UserAddress.findOneAndUpdate(
    { userId },
    { $pull: { addresses: addressId } },
    { new: true },
  );

  // Then attempt to delete from Address collection
  try {
    const deletedAddress = await Address.findOneAndDelete({
      addressId,
    });

    if (!deletedAddress) {
      // Address not found - this is an orphaned ID case
      console.log(
        `[WARN] Orphaned address ID removed for userId: ${userId}, addressId: ${addressId}`
      );
    }
  } catch (error) {
    // Log error but don't throw - deletion is idempotent
    console.log(
      `[WARN] Error deleting address from Address collection: ${error.message}`
    );
  }

  // Always return success - idempotent deletion
  return {
    statusCode: 200,
    message: "Address deleted successfully",
    data: null,
    success: true,
  };
};

export {
  getAddressSuggestionsService,
  createAddressService,
  updatedAddressService,
  getSearchSuggestionsService,
  getSavedAddressService,
  deleteSavedAddressService,
};
