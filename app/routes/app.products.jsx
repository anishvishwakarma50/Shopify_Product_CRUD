import { redirect } from "react-router";
import { authenticate } from "../shopify.server";
import { useLoaderData, Form } from "react-router";

// ----------------------
// BACKEND: LOADER (READ)
// ----------------------
export async function loader({ request }) {
  const { admin } = await authenticate.admin(request);

  const response = await admin.graphql(`
    {
      products(first: 25) {
        nodes {
          id
          title
        }
      }
    }
  `);

  const {
    data: { products },
  } = await response.json();

  return Response.json(products.nodes);
}

// -------------------------------
// BACKEND: ACTION (CREATE / UPDATE / DELETE)
// -------------------------------
export async function action({ request }) {
  const { admin } = await authenticate.admin(request);
  const form = await request.formData();
  const intent = form.get("intent");

  // CREATE PRODUCT
  if (intent === "create") {
    const title = form.get("title");

    await admin.graphql(`
      mutation {
        productCreate(input: { title: "${title}" }) {
          product { id title }
          userErrors { message }
        }
      }
    `);

    return redirect("/app/products");
  }

  // UPDATE PRODUCT
  if (intent === "update") {
    const id = form.get("id");
    const title = form.get("title");

    await admin.graphql(`
      mutation {
        productUpdate(input: { id: "${id}", title: "${title}" }) {
          product { id title }
          userErrors { message }
        }
      }
    `);

    return redirect("/app/products");
  }

  // DELETE PRODUCT
  if (intent === "delete") {
    const id = form.get("id");

    await admin.graphql(`
      mutation {
        productDelete(input: { id: "${id}" }) {
          deletedProductId
          userErrors { message }
        }
      }
    `);

    return redirect("/app/products");
  }

  return Response.json({ status: "unknown action" });
}

// ----------------------
// FRONTEND: REACT UI
// ----------------------
export default function ProductsPage() {
  const products = useLoaderData();

  return (
    <div style={{ padding: 20 }}>
      <h1>Shopify Product CRUD</h1>

      {/* CREATE PRODUCT */}
      <Form method="post" style={{ marginBottom: 20 }}>
        <input type="hidden" name="intent" value="create" />
        <input name="title" placeholder="New Product Title" required />
        <button type="submit">Create Product</button>
      </Form>

      <hr />

      {/* LIST + UPDATE + DELETE */}
      {products.map((p) => (
        <div key={p.id} style={{ marginBottom: 30 }}>
          <strong>{p.title}</strong>

          {/* UPDATE */}
          <Form method="post" style={{ marginTop: 10 }}>
            <input type="hidden" name="intent" value="update" />
            <input type="hidden" name="id" value={p.id} />
            <input name="title" placeholder="New title" required />
            <button type="submit">Update</button>
          </Form>

          {/* DELETE */}
          <Form method="post" style={{ marginTop: 5 }}>
            <input type="hidden" name="intent" value="delete" />
            <input type="hidden" name="id" value={p.id} />
            <button type="submit" style={{ color: "red" }}>
              Delete
            </button>
          </Form>

          <hr />
        </div>
      ))}
    </div>
  );
}
