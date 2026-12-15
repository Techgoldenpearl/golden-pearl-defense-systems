import { getOrders } from "@/server/store";
import { adminPage } from "@/server/auth";
import { OrdersList } from "@/components/admin/Panels";

export default async function OrdersPage() {
  await adminPage();
  return (
    <>
      <h1 className="text-3xl font-bold">Orders</h1>
      <p className="mb-8 mt-2 text-white/65">Newest first. Change the status as you pack and ship each order.</p>
      <OrdersList orders={await getOrders()} />
    </>
  );
}
