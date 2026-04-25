import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  LogOut,
  Loader2,
  Phone,
  MapPin,
  Package,
  Navigation,
  Clock,
  ArrowLeft,
  ChevronRight,
} from "lucide-react";
import {
  subscribeToExecOrders,
  updateOrderStatus,
  removeDeliveryExecutive,
  type OrderData,
} from "@/lib/firebase";
import { toast } from "@/hooks/use-toast";
import eggLogo from "@/assets/logo-egg-png.png";

const stepLabels = ["New", "Assigned", "Out", "Delivered"];

const statusToStep: Record<string, number> = {
  new: 1,
  accepted: 2,
  out: 3,
  delivered: 4,
};

const DeliveryOrders = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);

  const execId = localStorage.getItem("execId");
  const execName = localStorage.getItem("execName");

  useEffect(() => {
    if (!execId) {
      navigate("/delivery");
      return;
    }
    const unsub = subscribeToExecOrders(execId, (orders) => {
      setOrders(orders);
      setLoading(false);
    });
    return unsub;
  }, [execId, navigate]);

  const handleLogout = async () => {
    if (execId) {
      try {
        await removeDeliveryExecutive(execId);
      } catch {}
    }
    localStorage.removeItem("execId");
    localStorage.removeItem("execName");
    navigate("/delivery");
  };

  const handleMarkOut = async (orderId: string) => {
    try {
      await updateOrderStatus(orderId, "out");
      toast({ title: "Marked as out for delivery" });
    } catch {
      toast({ title: "Failed to update", variant: "destructive" });
    }
  };

  const handleMarkDelivered = async (orderId: string) => {
    try {
      await updateOrderStatus(orderId, "delivered");
      toast({ title: "Marked as delivered ✓" });
    } catch {
      toast({ title: "Failed to update", variant: "destructive" });
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp?.toDate) return "";
    const d = timestamp.toDate();
    return (
      d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) +
      ", " +
      d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })
    );
  };

  const formatTime = (timestamp: any) => {
    if (!timestamp?.toDate) return "";
    return timestamp.toDate().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  };

  const activeOrders = orders.filter((o) => o.status !== "delivered");
  const deliveredOrders = orders.filter((o) => o.status === "delivered");

  const viewingOrder = selectedOrder ? orders.find((o) => o.id === selectedOrder) : null;

  if (loading) {
    return (
      <div className="min-h-screen bg-amber-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
      </div>
    );
  }

  // Detail view for a selected order
  if (viewingOrder) {
    const currentStep = statusToStep[viewingOrder.status] || 1;
    const statusBadge: Record<string, { bg: string; text: string; label: string }> = {
      new: { bg: "bg-blue-100", text: "text-blue-700", label: "New" },
      accepted: { bg: "bg-orange-100", text: "text-orange-700", label: "Assigned" },
      out: { bg: "bg-amber-100", text: "text-amber-700", label: "Out for Delivery" },
      delivered: { bg: "bg-green-100", text: "text-green-700", label: "Delivered" },
    };
    const badge = statusBadge[viewingOrder.status] || statusBadge.new;

    return (
      <div className="min-h-screen bg-amber-50/60">
        {/* Header */}
        <div className="bg-white px-4 py-4 pt-[calc(env(safe-area-inset-top)+1rem)] flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <button onClick={() => setSelectedOrder(null)} className="p-1">
              <ArrowLeft className="h-5 w-5 text-slate-700" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-slate-900">Order Details</h1>
              <p className="text-xs text-slate-500">{formatDate(viewingOrder.createdAt)}</p>
            </div>
          </div>
          <Badge className={`${badge.bg} ${badge.text} border-0`}>{badge.label}</Badge>
        </div>

        <div className="p-4 space-y-4 max-w-lg mx-auto">
          {/* Stepper */}
          <Card className="border-0 shadow-sm">
            <CardContent className="py-5 px-4">
              <div className="flex items-center justify-between">
                {stepLabels.map((label, idx) => {
                  const step = idx + 1;
                  const isActive = step <= currentStep;
                  const isCurrent = step === currentStep;
                  return (
                    <div key={label} className="flex items-center flex-1 last:flex-none">
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                            isActive ? "bg-orange-500 text-white" : "bg-slate-200 text-slate-500"
                          } ${isCurrent ? "ring-2 ring-orange-300" : ""}`}
                        >
                          {step}
                        </div>
                        <span className={`text-[10px] mt-1 ${isActive ? "text-orange-600 font-semibold" : "text-slate-400"}`}>
                          {label}
                        </span>
                      </div>
                      {idx < stepLabels.length - 1 && (
                        <div className={`flex-1 h-0.5 mx-1 mt-[-12px] ${step < currentStep ? "bg-orange-500" : "bg-slate-200"}`} />
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Customer Info */}
          <Card className="border-0 shadow-sm">
            <CardContent className="py-4 px-4 space-y-0 divide-y divide-slate-100">
              <div className="flex items-center justify-between pb-3">
                <div>
                  <p className="text-xs text-slate-500">Customer</p>
                  <p className="font-bold text-slate-900 text-lg">{viewingOrder.name}</p>
                </div>
                <a href={`tel:${viewingOrder.phone}`} className="w-10 h-10 rounded-full bg-green-50 border border-green-200 flex items-center justify-center">
                  <Phone className="h-4 w-4 text-green-600" />
                </a>
              </div>

              <div className="flex items-start gap-3 py-3">
                <div className="w-9 h-9 rounded-full bg-orange-50 flex items-center justify-center mt-0.5">
                  <Phone className="h-4 w-4 text-orange-500" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Phone</p>
                  <p className="font-semibold text-slate-800">+91 {viewingOrder.phone}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 py-3">
                <div className="w-9 h-9 rounded-full bg-orange-50 flex items-center justify-center mt-0.5">
                  <Package className="h-4 w-4 text-orange-500" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Quantity</p>
                  <p className="font-semibold text-slate-800">{viewingOrder.quantity} trays</p>
                </div>
              </div>

              <div className="flex items-start gap-3 py-3">
                <div className="w-9 h-9 rounded-full bg-orange-50 flex items-center justify-center mt-0.5">
                  <MapPin className="h-4 w-4 text-orange-500" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Flat / House</p>
                  <p className="font-bold text-slate-800">{viewingOrder.flatNo}</p>
                  <p className="text-sm text-slate-500">{viewingOrder.street}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 py-3">
                <div className="w-9 h-9 rounded-full bg-orange-50 flex items-center justify-center mt-0.5">
                  <Clock className="h-4 w-4 text-orange-500" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Ordered at</p>
                  <p className="font-semibold text-slate-800">{formatDate(viewingOrder.createdAt)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Google Maps */}
          {viewingOrder.latitude && viewingOrder.longitude && (
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${viewingOrder.latitude},${viewingOrder.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Card className="border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="py-4 px-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
                    <Navigation className="h-5 w-5 text-blue-500" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-800">Open in Google Maps</p>
                    <p className="text-xs text-slate-500">Navigate to delivery location</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </CardContent>
              </Card>
            </a>
          )}

          {/* Action Buttons */}
          <div className="pt-2 pb-6">
            {viewingOrder.status === "accepted" && (
              <Button
                onClick={() => handleMarkOut(viewingOrder.id!)}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white py-6 text-base rounded-xl font-semibold"
              >
                Start Delivery (Out for Delivery)
              </Button>
            )}
            {viewingOrder.status === "out" && (
              <Button
                onClick={() => handleMarkDelivered(viewingOrder.id!)}
                className="w-full bg-green-600 hover:bg-green-700 text-white py-6 text-base rounded-xl font-semibold"
              >
                ✓ Mark as Delivered
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // List view
  return (
    <div className="min-h-screen bg-amber-50/60">
      {/* Header */}
      <div className="bg-white px-4 py-4 pt-[calc(env(safe-area-inset-top)+1rem)] flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
          <img src={eggLogo} alt="Logo" className="h-7 w-auto object-contain" />
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">New Orders</h1>
            <p className="text-[10px] text-slate-500 leading-none">{execName}</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={handleLogout}>
          <LogOut className="h-5 w-5 text-slate-600" />
        </Button>
      </div>

      <div className="p-4 max-w-lg mx-auto space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="border-0 shadow-sm">
            <CardContent className="py-3 px-3 text-center">
              <p className="text-2xl font-bold text-orange-500">{activeOrders.length}</p>
              <p className="text-xs text-slate-500">Active</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="py-3 px-3 text-center">
              <p className="text-2xl font-bold text-green-600">{deliveredOrders.length}</p>
              <p className="text-xs text-slate-500">Delivered</p>
            </CardContent>
          </Card>
        </div>

        {/* Active Orders */}
        {activeOrders.length > 0 && (
          <>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Pending Deliveries ({activeOrders.length})
            </p>
            {activeOrders.map((order) => (
              <Card
                key={order.id}
                className="border-0 shadow-sm cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => setSelectedOrder(order.id!)}
              >
                <CardContent className="py-4 px-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-bold text-slate-900">{order.name}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <Phone className="h-3 w-3" /> +91 {order.phone}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-orange-600">{order.quantity} trays</span>
                    </div>
                  </div>
                  <p className="text-sm text-slate-500 flex items-start gap-1 mb-2">
                    <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-orange-400" />
                    <span className="line-clamp-1">{order.flatNo}, {order.street}</span>
                  </p>
                  <div className="flex items-center justify-between">
                    <Button variant="link" className="text-orange-500 p-0 h-auto text-sm font-semibold">
                      View Details
                    </Button>
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      {formatTime(order.createdAt)} <ChevronRight className="h-3 w-3" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </>
        )}

        {activeOrders.length === 0 && (
          <Card className="border-0 shadow-sm">
            <CardContent className="py-8 text-center">
              <Package className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <p className="text-slate-400">No pending deliveries</p>
            </CardContent>
          </Card>
        )}

        {/* History */}
        {deliveredOrders.length > 0 && (
          <>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mt-6">
              Delivery History ({deliveredOrders.length})
            </p>
            {deliveredOrders.map((order) => (
              <Card
                key={order.id}
                className="border-0 shadow-sm cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => setSelectedOrder(order.id!)}
              >
                <CardContent className="py-3 px-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-800">{order.name}</p>
                      <p className="text-xs text-slate-500">{order.quantity} trays • {formatDate(order.createdAt)}</p>
                    </div>
                    <Badge className="bg-green-100 text-green-700 border-0">Delivered</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </>
        )}
      </div>
    </div>
  );
};

export default DeliveryOrders;
