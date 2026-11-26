
import { useState } from "react";
import { supabase } from "../../../lib/supabase";

export default function SupabaseConnectionTest() {
  const [status, setStatus] = useState(
    "Pronto para testar o banco de dados."
  );
  const [loading, setLoading] = useState(false);

  async function testDatabase() {
    setLoading(true);
    setStatus("Gravando e consultando dados...");

    try {
      // 1. Insere um registro no banco
      const { data: insertedData, error: insertError } = await supabase
        .from("connection_test")
        .insert({
          message: "Mylle OS conectado ao banco de dados!",
        })
        .select("id, message, created_at")
        .single();

      if (insertError) {
        throw insertError;
      }

      // 2. Consulta o registro recém-criado
      const { data: readData, error: readError } = await supabase
        .from("connection_test")
        .select("id, message, created_at")
        .eq("id", insertedData.id)
        .single();

      if (readError) {
        throw readError;
      }

      setStatus(
        `Sucesso! Registro ${readData.id} gravado e recuperado do banco.`
      );
    } catch (error) {
      console.error("Erro no teste do banco:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Erro desconhecido.";

      setStatus(`Falha no teste: ${message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-border bg-surface p-5">
      <h2 className="text-sm font-semibold text-foreground">
        Teste de banco de dados
      </h2>

      <p className="mt-2 break-words text-sm text-muted">
        {status}
      </p>

      <button
        onClick={testDatabase}
        disabled={loading}
        className="mt-4 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Testando..." : "Testar gravação e leitura"}
      </button>
    </section>
  );
}
