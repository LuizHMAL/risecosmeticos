const BASE_URL = process.env.BASE_URL ?? "http://127.0.0.1:3000";

const catalogProducts = [
  // === NATURA — Ciclo 01/2027 (Minas Gerais) ===
  {
    name: "Natura Kaiak Clássico Desodorante Colônia 100ml",
    description: "Linha Kaiak (Natura MG - Ciclo 01/2027). Fragrância aromática aquosa e refrescante para o dia a dia.",
    price: 109.90,
    stock: 20,
    image_url: "https://images.unsplash.com/photo-1594035910387-fea47794261f?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Natura Kaiak Aero Masculino 100ml",
    description: "Linha Kaiak (Natura MG - Ciclo 01/2027). Notas tônicas e verdes com frescor intenso.",
    price: 114.90,
    stock: 15,
    image_url: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Natura Luna Tradicional Desodorante Colônia 75ml",
    description: "Linha Luna (Natura MG - Ciclo 01/2027). Chipre brasileiro marcante com fundo amadeirado e toque floral.",
    price: 129.90,
    stock: 14,
    image_url: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Natura Luna Radiante Deo Parfum 75ml",
    description: "Linha Luna (Natura MG - Ciclo 01/2027). Fragrância chipre cítrica luminosa com flor de paramela.",
    price: 134.90,
    stock: 12,
    image_url: "https://images.unsplash.com/photo-1541643600914-78b084683601?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Natura Essencial Oud Deo Parfum 100ml",
    description: "Linha Essencial (Natura MG - Ciclo 01/2027). Alta perfumaria amadeirada intensa com madeira Oud e copaíba.",
    price: 179.90,
    stock: 10,
    image_url: "https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Natura Ekos Polpa Hidratante Corporal Castanha 400ml",
    description: "Linha Ekos (Natura MG - Ciclo 01/2027). Bioativos da Amazônia para nutrição profunda e pele macia.",
    price: 74.90,
    stock: 25,
    image_url: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Natura Ekos Óleo Trifásico Maracujá 200ml",
    description: "Linha Ekos (Natura MG - Ciclo 01/2027). Ação desodorante e hidratação perfumada com óleo bruto de maracujá.",
    price: 69.90,
    stock: 18,
    image_url: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Natura Tododia Hidratante Cereja e Avelã 400ml",
    description: "Linha Tododia (Natura MG - Ciclo 01/2027). Nutrição prebiótica que se adapta às necessidades da sua pele.",
    price: 59.90,
    stock: 30,
    image_url: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Natura Tododia Caixa de Sabonetes em Barra (5 un.)",
    description: "Linha Tododia (Natura MG - Ciclo 01/2027). Sabonetes vegetais cremosos com fragrância suave.",
    price: 34.90,
    stock: 40,
    image_url: "https://images.unsplash.com/photo-1600857062241-98e5dba7f214?w=600&auto=format&fit=crop&q=80",
  },

  // === DEMILLUS — Campanha Atual (Minas Gerais) ===
  {
    name: "DeMillus Sutiã Olimpo com Aro e Renda",
    description: "Linha Sutiãs DeMillus (Campanha Atual MG). Taças em espuma moldada com detalhe em renda elástica de alta sustentação.",
    price: 64.99,
    stock: 22,
    image_url: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "DeMillus Sutiã Habella Sem Aro Conforto",
    description: "Linha Sutiãs DeMillus (Campanha Atual MG). Modelagem anatômica sem aro, ideal para o uso diário com conforto.",
    price: 49.99,
    stock: 28,
    image_url: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "DeMillus Sutiã Vivace Redutor Reforçado",
    description: "Linha Sutiãs DeMillus (Campanha Atual MG). Alças largas e base reforçada para sustentação segura.",
    price: 72.99,
    stock: 16,
    image_url: "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "DeMillus Calcinha Biquíni Pele de Seda",
    description: "Linha Calcinhas DeMillus (Campanha Atual MG). Microfibra ultraleve com toque acetinado e acabamento sem marcar.",
    price: 29.99,
    stock: 35,
    image_url: "https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "DeMillus Calcinha Clássica Xamego Algodão",
    description: "Linha Calcinhas DeMillus (Campanha Atual MG). Confeccionada em algodão respirável com elástico suave na cintura.",
    price: 31.99,
    stock: 32,
    image_url: "https://images.unsplash.com/photo-1631729371254-42c2892f0e6e?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "DeMillus Cinta Modeladora Alta Med Compressão",
    description: "Linha Modeladores DeMillus (Campanha Atual MG). Alta compressão abdominal e lombar com tecido cetinete resistente.",
    price: 89.99,
    stock: 14,
    image_url: "https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "DeMillus Shortdoll Apricot Linha Noite",
    description: "Linha Noite DeMillus (Campanha Atual MG). Conjunto leve de blusa e short com toque macio para noites confortáveis.",
    price: 68.99,
    stock: 18,
    image_url: "https://images.unsplash.com/photo-1515377905703-c4788e51af15?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "DeMillus Camisola Curta Brigitte com Renda",
    description: "Linha Noite DeMillus (Campanha Atual MG). Camisola curta delicada com detalhes em renda elástica no decote.",
    price: 62.99,
    stock: 15,
    image_url: "https://images.unsplash.com/photo-1522338242992-e1a54906a8da?w=600&auto=format&fit=crop&q=80",
  },
];

async function seed() {
  const existingRes = await fetch(`${BASE_URL}/api/products?page=1&size=100`);
  if (!existingRes.ok) {
    throw new Error(`Falha ao consultar produtos existentes: ${existingRes.status}`);
  }
  const existingData = await existingRes.json();
  const existingNames = new Set(existingData.data.map((p) => p.name.toLowerCase()));

  let createdCount = 0;
  let skippedCount = 0;

  for (const product of catalogProducts) {
    if (existingNames.has(product.name.toLowerCase())) {
      skippedCount++;
      continue;
    }

    const res = await fetch(`${BASE_URL}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(product),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Erro ao cadastrar "${product.name}": ${res.status} ${errText}`);
    }
    createdCount++;
  }

  console.log(`Seed concluído! Cadastrados: ${createdCount}, Já existentes: ${skippedCount}, Total no catálogo: ${existingNames.size + createdCount}`);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
