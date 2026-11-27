"use client";

import Image from "next/image";
import Link from "next/link";
import { ProductBadges } from "@/components/shared/ProductBadges";
import { useAccount } from "./AccountProvider";
import { Badge, Icon, PageHeading } from "./ui";
import { DeliveryTimeline } from "./DeliveryTimeline";
import {
  dateLabel,
  money,
  orderTotal,
  statusLabel,
} from "@/lib/account/data";

export function OverviewPage() {
  const { state } = useAccount();
  const activeOrders = state.orders.filter(
    (o) => !["DELIVERED", "CANCELLED", "RETURNED"].includes(o.status),
  );
  const next =
    activeOrders.find((o) => o.status === "SHIPPED") ?? activeOrders[0];
  const address = state.addresses.find((a) => a.isDefaultShipping);
  return (
    <>
      <PageHeading
        title={`Welcome home, ${state.profile.name.split(" ")[0]}.`}
        description="Your orders, favourites and account, all in one place."
        action={
          <Link className="account-button" href="/products">
            Continue shopping <Icon name="arrow" size={15} />
          </Link>
        }
      />
      <div className="overview-stats">
        {[
          {
            title: "Total orders",
            value: state.orders.length,
            icon: "box",
            href: "/account/orders",
          },
          {
            title: "In progress",
            value: activeOrders.length,
            icon: "truck",
            href: "/account/orders?status=progress",
          },
          {
            title: "Wishlist",
            value: state.wishlist.length,
            icon: "heart",
            href: "/account/wishlist",
          },
          {
            title: "Saved addresses",
            value: state.addresses.length,
            icon: "pin",
            href: "/account/addresses",
          },
        ].map((card) => (
          <Link className="stat-card" href={card.href} key={card.title}>
            <Icon name={card.icon} />
            <div>
              <p>{card.title}</p>
              <strong>{String(card.value).padStart(2, "0")}</strong>
            </div>
            <span className="stat-arrow">
              <Icon name="arrow" size={14} />
            </span>
          </Link>
        ))}
      </div>
      <div className="overview-panels">
        <section className="account-card next-delivery">
          {next ? (
            <>
              <p className="account-eyebrow">YOUR NEXT DELIVERY</p>
              <div className="delivery-order-heading">
                <h2>Order #{next.code}</h2>
                <Badge tone={next.status.toLowerCase()}>
                  {statusLabel(next.status)}
                </Badge>
              </div>
              {next.items[0] && <div className="delivery-product">
                <Image
                  src={next.items[0].image ?? "/assets/hero/quality-living-room.webp"}
                  alt={next.items[0].name}
                  width={235}
                  height={160}
                  priority
                  unoptimized
                />
                <div>
                  <h3>{next.items[0].name}</h3>
                  <p>
                    {next.items[0].variant} <span> / </span> Qty{" "}
                    {next.items[0].quantity}
                  </p>
                  <div className="delivery-estimate">
                    <Icon name="calendar" />
                    <div>
                      <span>Delivery status</span>
                      <strong>{statusLabel(next.status)}</strong>
                    </div>
                  </div>
                </div>
              </div>}
              <div className="delivery-bottom">
                <DeliveryTimeline status={next.status} />
                <Link
                  className="account-button primary"
                  href={`/account/orders/${next.id}`}
                >
                  Track order <Icon name="arrow" size={15} />
                </Link>
              </div>
            </>
          ) : (
            <div className="overview-no-delivery">
              <Icon name="home" size={36} />
              <h2 className="account-section-title">All settled in.</h2>
              <p>
                No deliveries on the way. Find the next piece for your space.
              </p>
              <Link className="account-button primary" href="/products">
                Explore furniture
              </Link>
            </div>
          )}
        </section>
        <section className="account-card overview-account">
          <h2 className="account-section-title">Your account</h2>
          <div className="account-check-row">
            <span
              className={
                state.profile.isPhoneVerified ? "verified-dot" : "neutral-dot"
              }
            >
              <Icon
                name={state.profile.isPhoneVerified ? "check" : "lock"}
                size={13}
              />
            </span>
            <div>
              <strong>
                {state.profile.isPhoneVerified
                  ? "Phone verified"
                  : state.profile.phone ? "Phone not verified" : "No phone linked"}
              </strong>
              <p>{state.profile.phone}</p>
            </div>
          </div>
          <div className="account-check-row">
            <Icon name="pin" />
            <div>
              <strong>Default delivery</strong>
              <p>
                {address
                  ? `${address.label} · ${address.area}, ${address.city}`
                  : "No saved delivery address"}
              </p>
            </div>
          </div>
          <Link href="/account/addresses">
            Manage addresses <Icon name="arrow" size={17} />
          </Link>
          <Link href="/account/profile">
            Edit profile <Icon name="arrow" size={17} />
          </Link>
        </section>
      </div>
      <div className="account-section-heading">
        <h2 className="account-section-title">Recent orders</h2>
        <Link className="text-link" href="/account/orders">
          View all orders <Icon name="arrow" size={15} />
        </Link>
      </div>
      {state.orders.length > 0 ? <div className="account-table-scroll">
        <table className="account-table" role="table" aria-label="Recent orders">
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">Order no.</th>
              <th role="columnheader" scope="col">Order date</th>
              <th role="columnheader" scope="col">Items</th>
              <th role="columnheader" scope="col">Total</th>
              <th role="columnheader" scope="col">Status</th>
              <th role="columnheader" scope="col">
                <span className="sr-only">View order</span>
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {state.orders.slice(0, 3).map((order) => (
              <tr key={order.id} role="row">
                <td role="cell"><span className="account-table-label" aria-hidden="true">Order no.</span>#{order.code}</td>
                <td role="cell"><span className="account-table-label" aria-hidden="true">Order date</span>{dateLabel(order.date)}</td>
                <td role="cell"><span className="account-table-label" aria-hidden="true">Items</span>{order.items[0]?.name ?? "—"}</td>
                <td role="cell"><span className="account-table-label" aria-hidden="true">Total</span>{money(orderTotal(order))}</td>
                <td role="cell">
                  <span className="account-table-label" aria-hidden="true">Status</span>
                  <Badge tone={order.status.toLowerCase()}>
                    {statusLabel(order.status)}
                  </Badge>
                </td>
                <td role="cell">
                  <Link
                    className="text-link"
                    href={`/account/orders/${order.id}`}
                    aria-label={`View order ${order.code}`}
                  >
                    View order <Icon name="arrow" size={14} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div> : <p className="account-note">Your orders will appear here after checkout.</p>}
      <div className="account-section-heading">
        <h2 className="account-section-title">Saved for your space</h2>
        <Link className="text-link" href="/account/wishlist">
          View wishlist <Icon name="arrow" size={15} />
        </Link>
      </div>
      <div className="overview-favourites">
        {state.wishlist.slice(0, 3).map((product) => (
          <Link href="/account/wishlist" key={product.variantId}>
            <Image src={product.image} alt={product.name} width={320} height={200} unoptimized />
            <h3>{product.name}</h3>
            <ProductBadges product={product} className="mb-1" />
            <p>{product.isPriceOnRequest ? "Price on request" : money(product.price)}</p>
          </Link>
        ))}
        {!state.wishlist.length && (
          <p className="account-note">
            Your favourites will appear here.{" "}
            <Link className="text-link" href="/account/wishlist">
              Explore your wishlist
            </Link>
          </p>
        )}
      </div>
    </>
  );
}
