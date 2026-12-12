import {
  addToWishListService,
  deleteFromWishListService,
  getWishListService,
} from "../../modules/cart/user.wishlist.service.js";
import { ApiRes } from "../../shared/utils/index.js";
import { asyncHandler } from "../../shared/middleware/errorHandler.middleware.js";
// change
const userAddToWishList = asyncHandler(async (req, res) => {
  const { userId } = req.user;
  const { productId } = req.body || {};
  
  const result = await addToWishListService(userId, productId);

  return res
    .status(result.statusCode)
    .json(
      new ApiRes(
        result.statusCode,
        result.message,
        result.data,
        result.success,
      ),
    );
});

const userGetProductWishList = asyncHandler(async (req, res) => {
  const { userId } = req.user;
  const result = await getWishListService(userId);

  return res
    .status(result.statusCode)
    .json(
      new ApiRes(
        result.statusCode,
        result.message,
        result.data,
        result.success,
      ),
    );
});

const userDeleteFromProductWishList = asyncHandler(async (req, res) => {
  const { userId } = req.user;
  const { productId } = req.params;
  
  const result = await deleteFromWishListService(userId, productId);

  return res
    .status(200)
    .json(
      new ApiRes(
        result.statusCode,
        result.message,
        result.data,
        result.success,
      ),
    );
});

export {
  userAddToWishList,
  userGetProductWishList,
  userDeleteFromProductWishList,
};
