
import React, { useEffect, useState } from "react";
import {
  FaShoppingCart,
  FaBell,
  FaTimes
} from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";
import logocouponbite from "./Images/logocouponbite.jpeg";
import "./Navbar.css";

export default function Navbar() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // CHECK LOGIN USER
  useEffect(() => {
    const checkUser = () => {
      try {
        const savedUser =
          localStorage.getItem("foodCouponUser") ||
          localStorage.getItem("foodCouponLoggedInUser");

        setUser(savedUser ? JSON.parse(savedUser) : null);
      } catch (error) {
        console.error("Invalid user data:", error);
        setUser(null);
      }
    };

    checkUser();

    window.addEventListener("userUpdated", checkUser);
    window.addEventListener("storage", checkUser);

    return () => {
      window.removeEventListener("userUpdated", checkUser);
      window.removeEventListener("storage", checkUser);
    };
  }, []);

  // CART COUNT
  useEffect(() => {
    const updateCartCount = () => {
      const savedCart = localStorage.getItem("foodCart");

      if (!savedCart) {
        setCartCount(0);
        return;
      }

      try {
        const cart = JSON.parse(savedCart);

        if (!Array.isArray(cart)) {
          setCartCount(0);
          return;
        }

        const totalItems = cart.reduce(
          (total, item) =>
            total + Number(item.quantity || 1),
          0
        );

        setCartCount(totalItems);
      } catch (error) {
        console.error("Cart loading error:", error);
        setCartCount(0);
      }
    };

    updateCartCount();

    window.addEventListener("cartUpdated", updateCartCount);

    return () => {
      window.removeEventListener("cartUpdated", updateCartCount);
    };
  }, []);

  // LOAD NOTIFICATIONS
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/notifications"
        );

        if (!response.ok) {
          throw new Error("Failed to load notifications");
        }

        const data = await response.json();

        setNotifications(
          Array.isArray(data)
            ? data
            : Array.isArray(data.notifications)
              ? data.notifications
              : Array.isArray(data.data)
                ? data.data
                : []
        );
      } catch (error) {
        console.error("Notification loading error:", error);
      }
    };

    fetchNotifications();

    const interval = setInterval(fetchNotifications, 10000);

    return () => clearInterval(interval);
  }, []);

  // UNREAD NOTIFICATION COUNT
  const unreadCount = notifications.filter(
    (notification) => !notification.isRead
  ).length;

  // MARK NOTIFICATION AS READ
  const markAsRead = async (id) => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/notifications/${id}/read`,
        { method: "PUT" }
      );

      if (!response.ok) {
        throw new Error("Failed to mark notification as read");
      }

      setNotifications((prev) =>
        prev.map((notification) =>
          notification._id === id
            ? { ...notification, isRead: true }
            : notification
        )
      );
    } catch (error) {
      console.error("Notification read error:", error);
    }
  };

  // MARK ALL AS READ
  const markAllAsRead = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/notifications/read-all",
        { method: "PUT" }
      );

      if (!response.ok) {
        throw new Error("Failed to mark all as read");
      }

      setNotifications((prev) =>
        prev.map((notification) => ({
          ...notification,
          isRead: true
        }))
      );
    } catch (error) {
      console.error("Mark all read error:", error);
    }
  };

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("foodCouponUser");
    localStorage.removeItem("foodCouponLoggedInUser");
    localStorage.removeItem("foodCouponLogin");
    localStorage.removeItem("foodCouponRememberMe");

    setUser(null);

    window.dispatchEvent(new Event("userUpdated"));

    alert("Logout Successful!");
    navigate("/Login");
  };

  // USER DETAILS: prefer the currently loaded user
  const loggedInUser = user || (() => {
    try {
      return JSON.parse(
        localStorage.getItem("foodCouponLoggedInUser") || "null"
      );
    } catch {
      return null;
    }
  })();

  // RETURN UI
  return (
    <nav className="navbar">
      {/* LOGO */}
      <Link to="/" className="logo">
        <img
          src={logocouponbite}
          alt="CouponBite"
          className="logo-image"
        />
      </Link>

      {/* NAVIGATION */}
      <ul className="nav-links">
        <li><Link to="/">Home</Link></li>
        <li><Link to="/Menu">Menu</Link></li>
        <li><Link to="/Coupon">Coupons</Link></li>
        <li><Link to="/Order">Orders</Link></li>
        <li><Link to="/About">About</Link></li>
        <li><Link to="/Contact">Contact</Link></li>
      </ul>

      {/* RIGHT SIDE */}
      <div className="nav-right">
        {/* NOTIFICATIONS */}
        <div className="notification-wrapper">
          <button
            className="notification-btn"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <FaBell />

            {unreadCount > 0 && (
              <span className="notification-badge">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="notification-dropdown">
              <div className="notification-header">
                <div>
                  <h3>Notifications</h3>
                  <span>{unreadCount} unread</span>
                </div>

                <button
                  className="notification-close"
                  onClick={() => setShowNotifications(false)}
                >
                  <FaTimes />
                </button>
              </div>

              {notifications.length === 0 ? (
                <div className="no-notifications">
                  <FaBell />
                  <p>No notifications yet</p>
                </div>
              ) : (
                <>
                  <div className="notification-list">
                    {notifications.map((notification) => (
                      <div
                        key={notification._id}
                        className={`notification-item ${notification.isRead ? "read" : "unread"
                          }`}
                        onClick={() => markAsRead(notification._id)}
                      >
                        <div
                          className={`notification-icon ${notification.type}`}
                        >
                          {notification.type === "food" && "🍕"}
                          {notification.type === "restaurant" && "🏪"}
                          {notification.type === "coupon" && "🎟️"}
                        </div>

                        <div className="notification-content">
                          <h4>{notification.title}</h4>
                          <p>{notification.message}</p>
                          <small>
                            {new Date(
                              notification.createdAt
                            ).toLocaleString()}
                          </small>
                        </div>

                        {!notification.isRead && (
                          <span className="unread-dot"></span>
                        )}
                      </div>
                    ))}
                  </div>

                  {unreadCount > 0 && (
                    <button
                      className="mark-all-btn"
                      onClick={markAllAsRead}
                    >
                      Mark all as read
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* CART */}
        <button
          className="cartbtn"
          onClick={() => navigate("/Cart")}
        >
          <FaShoppingCart />
          <span>Cart ({cartCount})</span>
        </button>

        {/* PROFILE AND LOGOUT */}
        {loggedInUser ? (
          <div className="user-section">
            <Link to="/profile">
              👤 {loggedInUser.name || loggedInUser.fullName || loggedInUser.email || "Profile"}
            </Link>

            <button
              className="logoutbtn"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        ) : (
          <Link to="/Login">
            <button className="loginbtn">Login</button>
          </Link>
        )}
      </div>
    </nav>
  );
}
