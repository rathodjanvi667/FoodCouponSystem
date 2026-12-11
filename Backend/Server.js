const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const path = require("path");

const Food = require("./Models/Food");
const Coupon = require("./Models/Coupon");
const Order = require("./Models/Order");
const Restaurant = require("./Models/Restaurant");
const Notification = require("./Models/Notification");
const Contact = require("./Models/Contact");
const User = require("./Models/User");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/uploads", express.static(path.join(__dirname, "Uploads")));

mongoose
  .connect("mongodb://127.0.0.1:27017/FoodCouponSystem")
  .then(() => console.log("MongoDB Connected Successfully"))
  .catch((error) => console.log("MongoDB Connection Error:", error));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "Uploads/");
  },
  filename: (req, file, cb) => {
    cb(
      null,
      Date.now() +
      "-" +
      Math.round(Math.random() * 1e9) +
      path.extname(file.originalname)
    );
  },
});

const upload = multer({ storage });

const createNotification = async ({ title, message, type }) => {
  try {
    await Notification.create({
      title,
      message,
      type,
      isRead: false,
    });
  } catch (notificationError) {
    console.error(
      `${type.toUpperCase()} NOTIFICATION ERROR:`,
      notificationError.message
    );
  }
};

app.get("/", (req, res) => {
  res.json({ message: "Food Coupon System Backend Running" });
});

// AUTHENTICATION

const ADMIN_EMAIL = "admin@gmail.com";
const ADMIN_PASSWORD = "admin123";

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    const cleanName = name?.trim();
    const cleanEmail = email?.trim().toLowerCase();
    const cleanPhone = phone?.trim();

    if (!cleanName || !cleanEmail || !cleanPhone || !password) {
      return res.status(400).json({
        message: "Please fill all fields",
      });
    }

    const existingUser = await User.findOne({ email: cleanEmail });

    if (existingUser) {
      return res.status(400).json({
        message: "Email is already registered",
      });
    }

    if (cleanEmail === ADMIN_EMAIL) {
      return res.status(400).json({
        message: "This email cannot be registered",
      });
    }

    const user = new User({
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      password,
      role: "customer",
    });

    const savedUser = await user.save();

    res.status(201).json({
      message: "Registration successful",
      user: {
        _id: savedUser._id,
        name: savedUser.name,
        email: savedUser.email,
        phone: savedUser.phone,
        role: savedUser.role,
      },
    });
  } catch (error) {
    console.log("REGISTER ERROR:", error);
    res.status(500).json({
      message: "Failed to register",
      error: error.message,
    });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password, role } = req.body;
    const cleanEmail = email?.trim().toLowerCase();

    if (!cleanEmail || !password || !role) {
      return res.status(400).json({
        message: "Email, password and role are required",
      });
    }

    if (role === "admin") {
      if (cleanEmail !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
        return res.status(401).json({
          message: "Invalid admin email or password",
        });
      }

      return res.json({
        message: "Admin login successful",
        user: {
          name: "Admin",
          email: ADMIN_EMAIL,
          phone: "",
          role: "admin",
        },
      });
    }

    const user = await User.findOne({
      email: cleanEmail,
      role: "customer",
    });

    if (!user) {
      return res.status(401).json({
        message: "Customer not registered",
      });
    }

    if (user.password !== password) {
      return res.status(401).json({
        message: "Invalid password",
      });
    }

    res.json({
      message: "Customer login successful",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    console.log("LOGIN ERROR:", error);
    res.status(500).json({
      message: "Failed to login",
      error: error.message,
    });
  }
});

// USER PROFILE

app.get("/api/users/profile/:email", async (req, res) => {
  try {
    const email = req.params.email.trim().toLowerCase();
    const user = await User.findOne({ email }).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (error) {
    console.log("GET PROFILE ERROR:", error);
    res.status(500).json({ message: "Failed to get profile" });
  }
});

app.put("/api/users/profile/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const { name, email, phone } = req.body;
    const cleanName = name?.trim();
    const cleanEmail = email?.trim().toLowerCase();
    const cleanPhone = phone?.trim();

    if (!cleanName || !cleanEmail || !cleanPhone) {
      return res.status(400).json({
        message: "Name, email and phone are required",
      });
    }

    const existingUser = await User.findOne({
      email: cleanEmail,
      _id: { $ne: req.params.id },
    });

    if (existingUser) {
      return res.status(400).json({
        message: "Email is already registered",
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    console.log("UPDATE PROFILE ERROR:", error);
    res.status(500).json({
      message: "Failed to update profile",
      error: error.message,
    });
  }
});

// FOOD APIs

app.get("/api/foods", async (req, res) => {
  try {
    const { restaurantId } = req.query;

    const foods = restaurantId
      ? await Food.find({ restaurantId }).sort({ createdAt: -1 })
      : await Food.find().sort({ createdAt: -1 });

    res.json(foods);
  } catch (error) {
    console.log("GET FOOD ERROR:", error);
    res.status(500).json({ message: "Failed to get foods" });
  }
});

app.post("/api/foods", upload.single("image"), async (req, res) => {
  try {
    const {
      name,
      price,
      category,
      restaurantId,
      restaurantName,
      description,
    } = req.body;

    if (!name || !price || !category) {
      return res.status(400).json({
        message: "Name, price and category are required",
      });
    }

    const food = new Food({
      name,
      price: Number(price),
      category,
      restaurantId,
      restaurantName,
      description,
      image: req.file ? `/uploads/${req.file.filename}` : "",
    });

    const savedFood = await food.save();

    await createNotification({
      title: "New Food Added 🍕",
      message: `${savedFood.name} has been added successfully.`,
      type: "food",
    });

    res.status(201).json({
      message: "Food added successfully",
      food: savedFood,
    });
  } catch (error) {
    console.log("ADD FOOD ERROR:", error);
    res.status(500).json({
      message: "Failed to add food",
      error: error.message,
    });
  }
});

app.delete("/api/foods/:id", async (req, res) => {
  try {
    const food = await Food.findByIdAndDelete(req.params.id);

    if (!food) {
      return res.status(404).json({ message: "Food not found" });
    }

    res.json({ message: "Food deleted successfully" });
  } catch (error) {
    console.log("DELETE FOOD ERROR:", error);
    res.status(500).json({ message: "Failed to delete food" });
  }
});


// RESTAURANT APIs

app.get("/api/restaurants", async (req, res) => {
  try {
    const restaurants = await Restaurant.find().sort({ createdAt: -1 });
    res.json(restaurants);
  } catch (error) {
    console.log("GET RESTAURANTS ERROR:", error);
    res.status(500).json({ message: "Failed to get restaurants" });
  }
});

app.get("/api/restaurants/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid restaurant ID" });
    }

    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({ message: "Restaurant not found" });
    }

    res.json(restaurant);
  } catch (error) {
    console.log("GET SINGLE RESTAURANT ERROR:", error);
    res.status(500).json({ message: "Failed to get restaurant" });
  }
});


app.post("/api/restaurants", upload.single("image"), async (req, res) => {
  try {
    const {
      name,
      location,
      category,
      description,
      status
    } = req.body;

    // Validate required fields
    if (!name || !location || !category) {
      return res.status(400).json({
        message: "Name, location and category are required"
      });
    }

    // Create restaurant
    const restaurant = new Restaurant({
      name: name.trim(),
      location: location.trim(),
      category: category.trim(),
      description: description || "",
      status: status || "Active",
      image: req.file
        ? `/uploads/${req.file.filename}`
        : ""
    });

    // Save to MongoDB
    const savedRestaurant = await restaurant.save();

    // Create notification
    await createNotification({
      title: "New Restaurant Added 🏪",
      message: `${savedRestaurant.name} has been added successfully.`,
      type: "restaurant"
    });

    return res.status(201).json({
      message: "Restaurant added successfully",
      restaurant: savedRestaurant
    });

  } catch (error) {
    console.error("ADD RESTAURANT ERROR:", error);

    return res.status(500).json({
      message: "Failed to add restaurant",
      error: error.message
    });
  }
});


app.put("/api/restaurants/:id", upload.single("image"), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid restaurant ID" });
    }

    const updateData = {
      name: req.body.name,
      location: req.body.location,
      description: req.body.description,
    };

    if (req.file) {
      updateData.image = `/uploads/${req.file.filename}`;
    }

    const restaurant = await Restaurant.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    if (!restaurant) {
      return res.status(404).json({ message: "Restaurant not found" });
    }

    res.json({
      message: "Restaurant updated successfully",
      restaurant,
    });
  } catch (error) {
    console.log("UPDATE RESTAURANT ERROR:", error);
    res.status(500).json({ message: "Failed to update restaurant" });
  }
});

app.delete("/api/restaurants/:id", async (req, res) => {
  try {
    const restaurant = await Restaurant.findByIdAndDelete(req.params.id);

    if (!restaurant) {
      return res.status(404).json({ message: "Restaurant not found" });
    }

    res.json({ message: "Restaurant deleted successfully" });
  } catch (error) {
    console.log("DELETE RESTAURANT ERROR:", error);
    res.status(500).json({ message: "Failed to delete restaurant" });
  }
});

// COUPON APIs

app.get("/api/coupons", async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json(coupons);
  } catch (error) {
    console.log("GET COUPONS ERROR:", error);
    res.status(500).json({ message: "Failed to get coupons" });
  }
});

app.post("/api/coupons", async (req, res) => {
  try {
    const {
      code,
      discount,
      minOrderAmount,
      validFrom,
      validUntil,
      store,
      description,
      type,
      status,
    } = req.body;

    if (!code || discount === undefined) {
      return res.status(400).json({
        message: "Coupon code and discount are required",
      });
    }

    if (Number(discount) < 1 || Number(discount) > 100) {
      return res.status(400).json({
        message: "Discount must be between 1% and 100%",
      });
    }

    const existingCoupon = await Coupon.findOne({
      code: code.toUpperCase(),
    });

    if (existingCoupon) {
      return res.status(400).json({
        message: "Coupon code already exists",
      });
    }

    const coupon = new Coupon({
      code: code.toUpperCase(),
      discount: Number(discount),
      minOrderAmount: Number(minOrderAmount) || 0,
      validFrom,
      validUntil,
      store,
      description,
      type: type || "admin",
      status: status || "generated",
      isActive: true,
    });

    const savedCoupon = await coupon.save();

    await createNotification({
      title: "New Coupon Created 🎟️",
      message: `Coupon ${savedCoupon.code} has been created successfully.`,
      type: "coupon",
    });

    res.status(201).json({
      message: "Coupon created successfully",
      coupon: savedCoupon,
    });
  } catch (error) {
    console.log("CREATE COUPON ERROR:", error);
    res.status(500).json({
      message: "Failed to create coupon",
      error: error.message,
    });
  }
});

app.get("/api/coupons/customer/:email", async (req, res) => {
  try {
    const email = req.params.email.trim().toLowerCase();

    const coupons = await Coupon.find({
      customerEmail: email,
      type: "generated",
    }).sort({ createdAt: -1 });

    res.json(coupons);
  } catch (error) {
    console.log("GET CUSTOMER COUPONS ERROR:", error);
    res.status(500).json({ message: "Failed to get customer coupons" });
  }
});

app.post("/api/coupons/generate", async (req, res) => {
  try {
    const {
      customerName,
      customerMobile,
      customerEmail,
      orderId,
      items,
      totalAmount,
    } = req.body;

    if (!customerEmail) {
      return res.status(400).json({
        message: "Customer email is required",
      });
    }

    const randomNumber = Math.floor(100000 + Math.random() * 900000);
    const couponCode = `SFC-${randomNumber}`;

    const validUntil = new Date();
    validUntil.setDate(validUntil.getDate() + 7);

    const coupon = new Coupon({
      code: couponCode,
      discount: 10,
      minOrderAmount: 0,
      validFrom: new Date(),
      validUntil,
      store: "All Restaurants",
      description: "Generated coupon after successful order",
      isActive: true,
      type: "generated",
      status: "generated",
      customerName,
      customerMobile,
      customerEmail: customerEmail.trim().toLowerCase(),
      orderId,
      items,
      totalAmount: Number(totalAmount) || 0,
    });

    const savedCoupon = await coupon.save();

    await createNotification({
      title: "Customer Coupon Generated 🎟️",
      message: `Coupon ${savedCoupon.code} was generated for ${savedCoupon.customerEmail}.`,
      type: "coupon",
    });

    res.status(201).json({
      message: "Coupon generated successfully",
      coupon: savedCoupon,
    });
  } catch (error) {
    console.log("GENERATE COUPON ERROR:", error);
    res.status(500).json({
      message: "Failed to generate coupon",
      error: error.message,
    });
  }
});

app.delete("/api/coupons/:id", async (req, res) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);

    if (!coupon) {
      return res.status(404).json({ message: "Coupon not found" });
    }

    res.json({ message: "Coupon deleted successfully" });
  } catch (error) {
    console.log("DELETE COUPON ERROR:", error);
    res.status(500).json({ message: "Failed to delete coupon" });
  }
});


// ORDER APIs

app.get("/api/orders", async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.log("GET ORDERS ERROR:", error);
    res.status(500).json({ message: "Failed to get orders" });
  }
});

app.get("/api/orders/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json(order);
  } catch (error) {
    console.log("GET SINGLE ORDER ERROR:", error);
    res.status(500).json({ message: "Failed to get order" });
  }
});

app.post("/api/orders", async (req, res) => {
  try {
    const {
      customer,
      customerEmail,
      name,
      mobile,
      address,
      city,
      state,
      pincode,
      paymentMethod,
      items,
      subtotal,
      deliveryFee,
      gst,
      discount,
      total,
      totalAmount,
      couponCode,
    } = req.body;

    const customerName = customer || name;

    const finalTotal =
      total !== undefined ? Number(total) : Number(totalAmount);

    if (
      !customerName ||
      !customerEmail ||
      !mobile ||
      !address ||
      !city ||
      !state ||
      !pincode ||
      !paymentMethod ||
      !items ||
      !items.length ||
      isNaN(finalTotal)
    ) {
      return res.status(400).json({
        message: "Please provide all required details",
      });
    }

    const orderNumber = `ORD-${Date.now()}`;

    const order = new Order({
      orderNumber,
      customer: customerName,
      customerEmail: customerEmail.trim().toLowerCase(),
      mobile,
      address,
      city,
      state,
      pincode,
      items,
      subtotal: Number(subtotal) || 0,
      deliveryFee: Number(deliveryFee) || 0,
      gst: Number(gst) || 0,
      discount: Number(discount) || 0,
      total: finalTotal,
      paymentMethod,
      couponCode: couponCode || "",
      status: "Pending",
    });

    const savedOrder = await order.save();

    res.status(201).json({
      message: "Order placed successfully",
      order: savedOrder,
    });
  } catch (error) {
    console.log("CREATE ORDER ERROR:", error);
    res.status(500).json({
      message: "Failed to place order",
      error: error.message,
    });
  }
});

app.get("/api/orders/customer/:email", async (req, res) => {
  try {
    const email = req.params.email.trim().toLowerCase();

    const orders = await Order.find({
      customerEmail: email,
    }).sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    console.log("GET CUSTOMER ORDERS ERROR:", error);
    res.status(500).json({
      message: "Failed to get customer orders",
    });
  }
});

app.put("/api/orders/:id/status", async (req, res) => {
  try {
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ message: "Status is required" });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json({
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    console.log("UPDATE ORDER STATUS ERROR:", error);
    res.status(500).json({
      message: "Failed to update order status",
    });
  }
});

app.delete("/api/orders/:id", async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json({ message: "Order deleted successfully" });
  } catch (error) {
    console.log("DELETE ORDER ERROR:", error);
    res.status(500).json({ message: "Failed to delete order" });
  }
});

// NOTIFICATION APIs

app.get("/api/notifications", async (req, res) => {
  try {
    const notifications = await Notification.find().sort({
      createdAt: -1,
    });

    res.json(notifications);
  } catch (error) {
    console.log("GET NOTIFICATIONS ERROR:", error);
    res.status(500).json({
      message: "Failed to get notifications",
    });
  }
});

app.put("/api/notifications/:id/read", async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        message: "Notification not found",
      });
    }

    res.json({
      message: "Notification marked as read",
      notification,
    });
  } catch (error) {
    console.log("MARK NOTIFICATION READ ERROR:", error);
    res.status(500).json({
      message: "Failed to mark notification as read",
    });
  }
});

app.put("/api/notifications/read-all", async (req, res) => {
  try {
    await Notification.updateMany({}, { isRead: true });

    res.json({
      message: "All notifications marked as read",
    });
  } catch (error) {
    console.log("MARK ALL NOTIFICATIONS ERROR:", error);
    res.status(500).json({
      message: "Failed to update notifications",
    });
  }
});

// CONTACT APIs

app.post("/api/contact", async (req, res) => {
  try {
    console.log("CONTACT DATA:", req.body);

    const { name, email, subject, message } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Name is required" });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({ message: "Email is required" });
    }

    if (!subject || !subject.trim()) {
      return res.status(400).json({ message: "Subject is required" });
    }

    if (!message || !message.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }

    const newContact = new Contact({
      name: name.trim(),
      email: email.trim(),
      subject: subject.trim(),
      message: message.trim(),
      status: "Unread",
    });

    const savedContact = await newContact.save();

    await createNotification({
      title: "New Contact Message 📩",
      message: `${savedContact.name} sent a new message.`,
      type: "contact",
    });

    res.status(201).json({
      message: "Message sent successfully",
      contact: savedContact,
    });
  } catch (error) {
    console.log("CREATE CONTACT ERROR:", error);
    res.status(500).json({
      message: "Failed to send message",
      error: error.message,
    });
  }
});

app.get("/api/contacts", async (req, res) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });
    res.json(contacts);
  } catch (error) {
    console.log("GET CONTACT MESSAGES ERROR:", error);
    res.status(500).json({
      message: "Failed to get contact messages",
    });
  }
});

app.get("/api/contacts/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid contact ID",
      });
    }

    const contact = await Contact.findById(req.params.id);

    if (!contact) {
      return res.status(404).json({
        message: "Contact message not found",
      });
    }

    res.json(contact);
  } catch (error) {
    console.log("GET SINGLE CONTACT ERROR:", error);
    res.status(500).json({
      message: "Failed to get contact message",
    });
  }
});

app.put("/api/contacts/:id/read", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid contact ID",
      });
    }

    const updatedContact = await Contact.findByIdAndUpdate(
      req.params.id,
      { status: "Read" },
      { new: true }
    );

    if (!updatedContact) {
      return res.status(404).json({
        message: "Contact message not found",
      });
    }

    res.json({
      message: "Message marked as read",
      contact: updatedContact,
    });
  } catch (error) {
    console.log("MARK CONTACT READ ERROR:", error);
    res.status(500).json({
      message: "Failed to mark message as read",
    });
  }
});

app.delete("/api/contacts/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid contact ID",
      });
    }

    const deletedContact = await Contact.findByIdAndDelete(
      req.params.id
    );

    if (!deletedContact) {
      return res.status(404).json({
        message: "Contact message not found",
      });
    }

    res.json({
      message: "Contact message deleted successfully",
    });
  } catch (error) {
    console.log("DELETE CONTACT ERROR:", error);
    res.status(500).json({
      message: "Failed to delete contact message",
    });
  }
});

// START SERVER

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});