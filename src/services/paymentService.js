import { ObjectId } from "mongodb";
import { randomBytes } from "node:crypto";
import { getDB, getMongoClient } from "../config/database.js";

const getSslcommerzConfig = () => {
  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
  const isLive = process.env.SSLCOMMERZ_IS_LIVE === "true";
  const callbackBaseUrl = process.env.PAYMENT_CALLBACK_BASE_URL;

  if (!storeId || !storePassword || !callbackBaseUrl) {
    throw new Error("SSLCommerz configuration is incomplete.");
  }

  return {
    storeId,
    storePassword,
    callbackBaseUrl: callbackBaseUrl.replace(/\/+$/, ""),
    initUrl: isLive
      ? "https://securepay.sslcommerz.com/gwprocess/v4/api.php"
      : "https://sandbox.sslcommerz.com/gwprocess/v4/api.php",
    validationUrl: isLive
      ? "https://securepay.sslcommerz.com/validator/api/validationserverAPI.php"
      : "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php",
    queryUrl: isLive
      ? "https://securepay.sslcommerz.com/validator/api/merchantTransIDvalidationAPI.php"
      : "https://sandbox.sslcommerz.com/validator/api/merchantTransIDvalidationAPI.php",
  };
};

const getJsonResponse = async (response, message) => {
  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(message);
  }

  if (!response.ok || !data || typeof data !== "object") {
    throw new Error(message);
  }

  return data;
};

const normalizeAmount = (amount) => Number(Number(amount).toFixed(2));

export const initiatePayment = async (buyerId, orderId, customer) => {
  if (!ObjectId.isValid(buyerId) || !ObjectId.isValid(orderId)) {
    throw new Error("Invalid buyer or order ID.");
  }

  const config = getSslcommerzConfig();
  const db = getDB();
  const client = getMongoClient();

  const ordersCollection = db.collection("orders");
  const usersCollection = db.collection("users");
  const paymentsCollection = db.collection("payments");

  const buyerObjectId = new ObjectId(buyerId);
  const orderObjectId = new ObjectId(orderId);

  const order = await ordersCollection.findOne({
    _id: orderObjectId,
    buyerId: buyerObjectId,
  });

  if (!order) {
    throw new Error("Order not found.");
  }

  if (order.orderStatus !== "pending" || order.paymentStatus !== "unpaid") {
    throw new Error("This order is not available for payment.");
  }

   if (order.paymentId) {
     const existingPayment = await paymentsCollection.findOne({
       _id: order.paymentId,
       orderId: orderObjectId,
       buyerId: buyerObjectId,
       status: "initiated",
     });

     if (existingPayment?.gatewayUrl) {
       return {
         tranId: existingPayment.tranId,
         gatewayUrl: existingPayment.gatewayUrl,
       };
     }

     throw new Error(
       "A payment attempt is still being processed. Please try again later.",
     );
   }

  const amount = normalizeAmount(order.totalAmount);

  if (!Number.isFinite(amount) || amount < 10 || amount > 5000000) {
    throw new Error("Order amount is outside the supported payment range.");
  }

  const existingPayment = await paymentsCollection.findOne({
    orderId: orderObjectId,
    status: { $in: ["initiated", "review_required", "paid"] },
  });

  if (existingPayment) {
    throw new Error("A payment attempt already exists for this order.");
  }

  const buyer = await usersCollection.findOne(
    { _id: buyerObjectId },
    { projection: { name: 1, email: 1 } },
  );

  if (!buyer) {
    throw new Error("Buyer account not found.");
  }

  const customerName = customer?.name || buyer.name || "PixelMart Customer";
  const customerEmail = customer?.email || buyer.email;

  if (!customerEmail) {
    throw new Error("Customer email is required.");
  }

  const tranId = `PM-${Date.now()}-${randomBytes(5).toString("hex")}`;
  const now = new Date();

  const payment = {
    orderId: orderObjectId,
    buyerId: buyerObjectId,
    tranId,
    amount,
    currency: "BDT",
    status: "initiated",
    gateway: "sslcommerz",
    sessionKey: null,
    gatewayUrl: null,
    createdAt: now,
    updatedAt: now,
  };

  const session = client.startSession();

  try {
    await session.withTransaction(async () => {
      const currentOrder = await ordersCollection.findOne(
        {
          _id: orderObjectId,
          buyerId: buyerObjectId,
          orderStatus: "pending",
          paymentStatus: "unpaid",
          paymentId: null,
        },
        { session },
      );

      if (!currentOrder) {
        throw new Error("Order is no longer available for payment.");
      }

      const insertResult = await paymentsCollection.insertOne(payment, {
        session,
      });

      const updateResult = await ordersCollection.updateOne(
        {
          _id: orderObjectId,
          buyerId: buyerObjectId,
          orderStatus: "pending",
          paymentStatus: "unpaid",
          paymentId: null,
        },
        {
          $set: {
            paymentId: insertResult.insertedId,
            updatedAt: now,
          },
        },
        { session },
      );

      if (updateResult.modifiedCount !== 1) {
        throw new Error("Could not attach payment to the order.");
      }

      payment._id = insertResult.insertedId;
    });
  } finally {
    await session.endSession();
  }

  const callbackUrl = `${config.callbackBaseUrl}/api/payments`;

  const params = new URLSearchParams({
    store_id: config.storeId,
    store_passwd: config.storePassword,
    total_amount: amount.toFixed(2),
    currency: "BDT",
    tran_id: tranId,

    success_url: `${callbackUrl}/success`,
    fail_url: `${callbackUrl}/fail`,
    cancel_url: `${callbackUrl}/cancel`,
    ipn_url: `${callbackUrl}/ipn`,

    product_name: "PixelMart Digital Products",
    product_category: "Digital Products",
    product_profile: "general",
    shipping_method: "NO",
    num_of_item: String(order.items?.length || 1),

    cus_name: String(customerName).slice(0, 100),
    cus_email: String(customerEmail).slice(0, 100),
    cus_add1: String(customer?.address || "Not provided").slice(0, 100),
    cus_city: String(customer?.city || "Dhaka").slice(0, 50),
    cus_postcode: String(customer?.postcode || "1000").slice(0, 20),
    cus_country: String(customer?.country || "Bangladesh").slice(0, 50),
    cus_phone: String(customer?.phone || "01700000000").slice(0, 20),
  });

  let gatewayResponse;

  try {
    const response = await fetch(config.initUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    gatewayResponse = await getJsonResponse(
      response,
      "Could not communicate with SSLCommerz.",
    );
  } catch (error) {
    throw error;
  }

  if (gatewayResponse.status !== "SUCCESS" || !gatewayResponse.GatewayPageURL) {
    if (gatewayResponse.status === "FAILED") {
      const session = client.startSession();

      try {
        await session.withTransaction(async () => {
          await paymentsCollection.updateOne(
            { _id: payment._id, status: "initiated" },
            {
              $set: {
                status: "failed",
                updatedAt: new Date(),
              },
            },
            { session },
          );

          await ordersCollection.updateOne(
            {
              _id: orderObjectId,
              paymentId: payment._id,
              paymentStatus: "unpaid",
              orderStatus: "pending",
            },
            {
              $unset: { paymentId: "" },
              $set: { updatedAt: new Date() },
            },
            { session },
          );
        });
      } finally {
        await session.endSession();
      }
    }

    throw new Error(
      gatewayResponse.failedreason ||
        "SSLCommerz could not initialize the payment session.",
    );
  }

   const updateResult = await paymentsCollection.updateOne(
     { _id: payment._id, status: "initiated" },
     {
       $set: {
         sessionKey: gatewayResponse.sessionkey || null,
         gatewayUrl: gatewayResponse.GatewayPageURL,
         updatedAt: new Date(),
       },
     },
   );

   if (updateResult.matchedCount !== 1) {
     throw new Error(
       "Payment session was created, but the payment record could not be updated.",
     );
   }


  return {
    tranId,
    gatewayUrl: gatewayResponse.GatewayPageURL,
  };
};

export const validateSslcommerzTransaction = async (valId) => {
  if (typeof valId !== "string" || !valId.trim()) {
    throw new Error("Invalid payment validation ID.");
  }

  const config = getSslcommerzConfig();

  const url = new URL(config.validationUrl);
  url.searchParams.set("val_id", valId);
  url.searchParams.set("store_id", config.storeId);
  url.searchParams.set("store_passwd", config.storePassword);
  url.searchParams.set("format", "json");

  const response = await fetch(url);

  return getJsonResponse(
    response,
    "Could not validate the payment with SSLCommerz.",
  );
};

export const querySslcommerzTransaction = async (tranId) => {
  if (typeof tranId !== "string" || !tranId.trim()) {
    throw new Error("Invalid transaction ID.");
  }

  const config = getSslcommerzConfig();

  const url = new URL(config.queryUrl);
  url.searchParams.set("tran_id", tranId);
  url.searchParams.set("store_id", config.storeId);
  url.searchParams.set("store_passwd", config.storePassword);
  url.searchParams.set("v", "1");
  url.searchParams.set("format", "json");

  const response = await fetch(url);
  const data = await getJsonResponse(
    response,
    "Could not query the SSLCommerz transaction.",
  );

  if (data.APIConnect !== "DONE" || !Array.isArray(data.element)) {
    throw new Error("SSLCommerz returned an invalid transaction query.");
  }

  const matchingTransactions = data.element.filter(
    (item) => item.tran_id === tranId,
  );

  if (matchingTransactions.length === 0) {
    return null;
  }

  const successfulTransaction = matchingTransactions.find((item) =>
    ["VALID", "VALIDATED"].includes(item.status),
  );

  if (successfulTransaction) {
    return successfulTransaction;
  }

  matchingTransactions.sort(
    (a, b) =>
      new Date(b.tran_date || 0).getTime() -
      new Date(a.tran_date || 0).getTime(),
  );

  return matchingTransactions[0];
};

export const verifyPayment = async (valId) => {
  const validation = await validateSslcommerzTransaction(valId);

  if (validation.APIConnect !== "DONE") {
    throw new Error("SSLCommerz could not connect to the validation service.");
  }

  if (!["VALID", "VALIDATED"].includes(validation.status)) {
    throw new Error("Payment has not been successfully validated.");
  }

  if (!validation.tran_id || validation.val_id !== valId.trim()) {
    throw new Error("Payment validation details do not match.");
  }

  if (!["0", "1", 0, 1].includes(validation.risk_level)) {
    throw new Error("SSLCommerz returned an invalid risk level.");
  }

  const db = getDB();
  const paymentsCollection = db.collection("payments");
  const ordersCollection = db.collection("orders");

  const payment = await paymentsCollection.findOne({
    tranId: validation.tran_id,
    gateway: "sslcommerz",
  });

  if (!payment) {
    throw new Error("Payment record not found.");
  }

  if (
    !["initiated", "failed", "cancelled", "review_required", "paid"].includes(
      payment.status,
    )
  ) {
    throw new Error("This payment cannot be verified.");
  }

  const receivedAmount = normalizeAmount(validation.amount);
  const expectedAmount = normalizeAmount(payment.amount);

  if (
    !Number.isFinite(receivedAmount) ||
    receivedAmount !== expectedAmount ||
    validation.currency !== payment.currency
  ) {
    throw new Error("Payment amount or currency does not match.");
  }

  const order = await ordersCollection.findOne({
    _id: payment.orderId,
    buyerId: payment.buyerId,
  });

  if (!order) {
    throw new Error("Related order not found.");
  }

  if (
    normalizeAmount(order.totalAmount) !== expectedAmount ||
    order.currency !== payment.currency
  ) {
    throw new Error("Order amount or currency does not match the payment.");
  }

  return {
    payment,
    order,
    validation,
  };
};


export const completePayment = async (valId) => {
  const { payment, order, validation } = await verifyPayment(valId);

  const db = getDB();
  const client = getMongoClient();

  const paymentsCollection = db.collection("payments");
  const ordersCollection = db.collection("orders");
  const cartsCollection = db.collection("carts");

  const receiptDetails = {
    orderId: order._id.toString(),
    amount: payment.amount,
    currency: payment.currency,
  };

  if (payment.status === "paid") {
    if (order.paymentStatus !== "paid" || order.orderStatus !== "completed") {
      throw new Error("Payment and order statuses are inconsistent.");
    }

    return {
      message: "Payment has already been completed.",
      paymentStatus: "paid",
      orderStatus: "completed",
      ...receiptDetails,
    };
  }

  if (payment.status === "review_required") {
    return {
      message: "Payment is awaiting manual review.",
      paymentStatus: "review_required",
      requiresReview: true,
      ...receiptDetails,
    };
  }

  const session = client.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      const currentPayment = await paymentsCollection.findOne(
        { _id: payment._id },
        { session },
      );

      const currentOrder = await ordersCollection.findOne(
        { _id: order._id },
        { session },
      );

      if (!currentPayment || !currentOrder) {
        throw new Error("Payment or order record no longer exists.");
      }

     if (currentPayment.status === "paid") {
       if (
         currentOrder.paymentStatus !== "paid" ||
         currentOrder.orderStatus !== "completed"
       ) {
         throw new Error("Payment and order statuses are inconsistent.");
       }

       result = {
         message: "Payment has already been completed.",
         paymentStatus: "paid",
         orderStatus: "completed",
       };
       return;
     }

      if (currentPayment.status === "review_required") {
        result = {
          message: "Payment is awaiting manual review.",
          paymentStatus: "review_required",
          requiresReview: true,
        };
        return;
      }

      if (currentPayment.status === "late_success") {
        result = {
          message: "Payment requires manual reconciliation.",
          paymentStatus: "late_success",
          requiresReview: true,
        };
        return;
      }

      if (
        currentPayment.status !== "initiated" &&
        currentPayment.status !== "failed" &&
        currentPayment.status !== "cancelled"
      ) {
        throw new Error("This payment cannot be completed.");
      }

      if (
        currentOrder.paymentStatus !== "unpaid" ||
        currentOrder.orderStatus !== "pending"
      ) {
        await paymentsCollection.updateOne(
          { _id: currentPayment._id },
          {
            $set: {
              status: "late_success",
              valId: validation.val_id,
              updatedAt: new Date(),
            },
          },
          { session },
        );

        result = {
          message: "Payment succeeded, but the order requires reconciliation.",
          paymentStatus: "late_success",
          requiresReview: true,
        };
        return;
      }

      if (
        currentOrder.paymentId &&
        !currentOrder.paymentId.equals(currentPayment._id)
      ) {
        await paymentsCollection.updateOne(
          { _id: currentPayment._id },
          {
            $set: {
              status: "late_success",
              valId: validation.val_id,
              updatedAt: new Date(),
            },
          },
          { session },
        );

        result = {
          message:
            "Payment succeeded, but another payment is attached to this order.",
          paymentStatus: "late_success",
          requiresReview: true,
        };
        return;
      }

      if (String(validation.risk_level) === "1") {
        await paymentsCollection.updateOne(
          { _id: currentPayment._id },
          {
            $set: {
              status: "review_required",
              valId: validation.val_id,
              updatedAt: new Date(),
            },
          },
          { session },
        );

        result = {
          message: "Payment is awaiting manual review.",
          paymentStatus: "review_required",
          requiresReview: true,
        };
        return;
      }

      const now = new Date();

      await paymentsCollection.updateOne(
        { _id: currentPayment._id },
        {
          $set: {
            status: "paid",
            valId: validation.val_id,
            paidAt: now,
            updatedAt: now,
          },
        },
        { session },
      );

      await ordersCollection.updateOne(
        { _id: currentOrder._id },
        {
          $set: {
            paymentStatus: "paid",
            orderStatus: "completed",
            paidAt: now,
            updatedAt: now,
          },
        },
        { session },
      );

      if (currentOrder.checkoutType !== "buy_now") {
        const cart = await cartsCollection.findOne(
          { userId: currentPayment.buyerId },
          { session },
        );

        if (cart?.items?.length) {
          for (const item of currentOrder.items || []) {
            const productId =
              item.productId instanceof ObjectId
                ? item.productId
                : new ObjectId(item.productId);

            const quantity = Number(item.quantity);

            if (!Number.isInteger(quantity) || quantity <= 0) {
              throw new Error("Invalid product quantity in the order.");
            }

            await cartsCollection.updateOne(
              {
                userId: currentPayment.buyerId,
                "items.productId": productId,
              },
              {
                $inc: {
                  "items.$.quantity": -quantity,
                },
                $set: {
                  updatedAt: now,
                },
              },
              { session },
            );
          }

          await cartsCollection.updateOne(
            { userId: currentPayment.buyerId },
            {
              $pull: {
                items: { quantity: { $lte: 0 } },
              },
              $set: { updatedAt: now },
            },
            { session },
          );
        }
      }

      result = {
        message: "Payment completed successfully.",
        paymentStatus: "paid",
        orderStatus: "completed",
      };
    });

    return {
      ...result,
      ...receiptDetails,
    };
  } finally {
    await session.endSession();
  }
};


export const updatePaymentStatus = async (tranId, requestedStatus) => {
  if (typeof tranId !== "string" || !tranId.trim()) {
    throw new Error("Invalid transaction ID.");
  }

  if (!["failed", "cancelled"].includes(requestedStatus)) {
    throw new Error("Invalid payment status.");
  }

  const db = getDB();
  const client = getMongoClient();

  const paymentsCollection = db.collection("payments");
  const ordersCollection = db.collection("orders");

  const payment = await paymentsCollection.findOne({
    tranId,
    gateway: "sslcommerz",
  });

  if (!payment) {
    throw new Error("Payment record not found.");
  }

  const receiptDetails = {
    orderId: payment.orderId.toString(),
    amount: payment.amount,
    currency: payment.currency,
  };

  if (payment.status === "paid") {
    return {
      updated: false,
      status: "paid",
      message: "Payment has already been completed.",
      ...receiptDetails,
    };
  }

  if (payment.status === "review_required") {
    return {
      updated: false,
      status: "review_required",
      message: "Payment is awaiting manual review.",
      ...receiptDetails,
    };
  }

  if (payment.status !== "initiated") {
    return {
      updated: false,
      status: payment.status,
      message: "Payment is already processed.",
      ...receiptDetails,
    };
  }

  const transaction = await querySslcommerzTransaction(payment.tranId);

  if (!transaction) {
    return {
      updated: false,
      status: "initiated",
      message: "Gateway has not returned a transaction record yet.",
      ...receiptDetails,
    };
  }

  const transactionAmount = normalizeAmount(transaction.amount);
  const transactionCurrency = transaction.currency_type || transaction.currency;

  if (
    transaction.tran_id !== payment.tranId ||
    !Number.isFinite(transactionAmount) ||
    transactionAmount !== normalizeAmount(payment.amount) ||
    transactionCurrency !== payment.currency
  ) {
    throw new Error("Gateway transaction details do not match the payment.");
  }

  if (["VALID", "VALIDATED"].includes(transaction.status)) {
    if (!transaction.val_id) {
      throw new Error("Gateway did not return a validation ID.");
    }

    const result = await completePayment(transaction.val_id);

    return {
      updated: result.paymentStatus === "paid",
      ...result,
      orderId: result.orderId || receiptDetails.orderId,
      amount: result.amount ?? payment.amount,
      currency: result.currency || payment.currency,
    };
  }

  if (!["FAILED", "CANCELLED"].includes(transaction.status)) {
    return {
      updated: false,
      status: "initiated",
      message: "Gateway has not confirmed a final payment status.",
      ...receiptDetails,
    };
  }

  const finalStatus = transaction.status === "FAILED" ? "failed" : "cancelled";

  const session = client.startSession();

  try {
    let updated = false;

    await session.withTransaction(async () => {
      const currentPayment = await paymentsCollection.findOne(
        {
          _id: payment._id,
          status: "initiated",
        },
        { session },
      );

      if (!currentPayment) {
        return;
      }

      await paymentsCollection.updateOne(
        {
          _id: payment._id,
          status: "initiated",
        },
        {
          $set: {
            status: finalStatus,
            updatedAt: new Date(),
          },
        },
        { session },
      );

      await ordersCollection.updateOne(
        {
          _id: payment.orderId,
          paymentId: payment._id,
          paymentStatus: "unpaid",
          orderStatus: "pending",
        },
        {
          $unset: {
            paymentId: "",
          },
          $set: {
            updatedAt: new Date(),
          },
        },
        { session },
      );

      updated = true;
    });

    return {
      updated,
      status: updated ? finalStatus : payment.status,
      message: updated
        ? "Gateway-confirmed payment status recorded."
        : "Payment was already processed.",
      ...receiptDetails,
    };
  } finally {
    await session.endSession();
  }
};


export const getAdminPayments = async ({
  page = 1,
  limit = 10,
  status,
  search = "",
}) => {
  const db = getDB();

  const paymentsCollection = db.collection("payments");
  const ordersCollection = db.collection("orders");
  const usersCollection = db.collection("users");

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 50
  ) {
    const error = new Error("Invalid pagination parameters.");
    error.statusCode = 400;
    throw error;
  }

  const filter = {};

  if (status) {
    filter.status = status;
  }

  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.tranId = { $regex: escapedSearch, $options: "i" };
  }

  const skip = (page - 1) * limit;

  const [payments, totalPayments] = await Promise.all([
    paymentsCollection
      .find(filter)
      .project({
        orderId: 1,
        buyerId: 1,
        tranId: 1,
        amount: 1,
        currency: 1,
        status: 1,
        gateway: 1,
        createdAt: 1,
        updatedAt: 1,
        paidAt: 1,
      })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),

    paymentsCollection.countDocuments(filter),
  ]);

  const enrichedPayments = await Promise.all(
    payments.map(async (payment) => {
      const [order, buyer] = await Promise.all([
        ordersCollection.findOne(
          { _id: payment.orderId },
          {
            projection: {
              totalAmount: 1,
              currency: 1,
              orderStatus: 1,
              paymentStatus: 1,
              createdAt: 1,
            },
          },
        ),

        usersCollection.findOne(
          { _id: payment.buyerId },
          {
            projection: {
              name: 1,
              email: 1,
            },
          },
        ),
      ]);

      return {
        ...payment,
        order: order || null,
        buyer: buyer || null,
      };
    }),
  );

  const totalPages = Math.ceil(totalPayments / limit);

  return {
    payments: enrichedPayments,
    pagination: {
      totalPayments,
      currentPage: page,
      totalPages,
      limit,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
};