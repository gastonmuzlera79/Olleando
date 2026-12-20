import type { Metadata } from "next";
import Plan from "@/componentes/Plan";

export const metadata: Metadata = { title: "Planificar comidas" };

export default function PaginaPlan() {
  return (
    <div className="pila-grande">
      <div className="pila" style={{ gap: 10 }}>
        <h1>Planificá tus comidas y tu compra</h1>
        <p className="apagado" style={{ maxWidth: "60ch" }}>
          Contanos cuántos son y qué no comen. Armamos un menú con platos principales y la lista de lo que te falta,
          descontando lo que ya cargaste en tu despensa.
        </p>
      </div>
      <Plan />
    </div>
  );
}
