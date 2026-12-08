
import type { FormEvent, Dispatch, SetStateAction } from "react";
import type {
  LibraryItem,
  LibraryItemInput,
  LibraryStatus,
  MediaType,
} from "../types";

import { emptyItemForm } from "../utils/libraryConfig";
import { FormField, Modal } from "./LibraryUI";
import GenreTagInput from "./GenreTagInput";

interface LibraryItemModalProps {
  open: boolean;
  editingItem: LibraryItem | null;
  selectedMediaTypeForForm: MediaType | null;
  setSelectedMediaTypeForForm: (value: MediaType | null) => void;
  itemForm: LibraryItemInput;
  setItemForm: Dispatch<SetStateAction<LibraryItemInput>>;
  saving: boolean;
  actionError: string | null;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export default function LibraryItemModal({
  open,
  editingItem,
  selectedMediaTypeForForm,
  setSelectedMediaTypeForForm,
  itemForm,
  setItemForm,
  saving,
  actionError,
  onClose,
  onSubmit,
}: LibraryItemModalProps) {
  if (!open) return null;

  return (
    <Modal
      title={editingItem ? "Editar título" : "Adicionar à Biblioteca"}
      onClose={onClose}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {/* PRIMEIRA ETAPA: ESCOLHA DA MÍDIA */}
        <div className="rounded-xl border border-violet-500/20 bg-violet-500/[0.04] p-4">
          <FormField label="O que você deseja adicionar?">
            <select
              required
              value={selectedMediaTypeForForm ?? ""}
              onChange={(event) => {
                const mediaType = event.target.value as MediaType;

                setSelectedMediaTypeForForm(mediaType);

                setItemForm({
                  ...emptyItemForm,
                  media_type: mediaType,
                  added_at: new Date().toISOString().slice(0, 10),
                });
              }}
              className="form-input"
            >
              <option value="" disabled>
                Selecione o tipo de mídia
              </option>
              <option value="livro">Livro</option>
              <option value="filme">Filme</option>
              <option value="serie">Série</option>
              <option value="anime">Anime</option>
              <option value="manga_hq">Mangá / HQ</option>
            </select>
          </FormField>

          <p className="mt-2 text-xs text-slate-500">
            Primeiro escolha o tipo de conteúdo. Os campos específicos aparecerão
            em seguida.
          </p>
        </div>

        {/* SEGUNDA ETAPA: CAMPOS DO CONTEÚDO */}
        {selectedMediaTypeForForm && (
          <>
            <FormField label="Título *">
              <input
                required
                autoFocus
                value={itemForm.title}
                onChange={(event) =>
                  setItemForm({ ...itemForm, title: event.target.value })
                }
                className="form-input"
                placeholder="Nome do conteúdo"
              />
            </FormField>

            <FormField label="Status">
              <select
                value={itemForm.status}
                onChange={(event) =>
                  setItemForm({
                    ...itemForm,
                    status: event.target.value as LibraryStatus,
                  })
                }
                className="form-input"
              >
                <option value="planejado">Planejado</option>
                <option value="em_andamento">Em andamento</option>
                <option value="concluido">Concluído</option>
                <option value="pausado">Pausado</option>
                <option value="abandonado">Abandonado</option>
              </select>
            </FormField>

            {/* LIVROS */}
            {itemForm.media_type === "livro" && (
              <>
                <FormField label="Autor">
                  <input
                    value={itemForm.creator ?? ""}
                    onChange={(event) =>
                      setItemForm({ ...itemForm, creator: event.target.value })
                    }
                    className="form-input"
                    placeholder="Nome do autor"
                  />
                </FormField>

                <FormField label="Gêneros literários">
                  <GenreTagInput
                    value={itemForm.genres ?? []}
                    onChange={(genres) =>
                      setItemForm({ ...itemForm, genres })
                    }
                  />
                </FormField>

                <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                  <p className="mb-3 text-sm font-medium text-white">
                    Acompanhamento da leitura
                  </p>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormField label="Total de páginas">
                      <input
                        type="number"
                        min="1"
                        value={itemForm.progress_total ?? ""}
                        onChange={(event) =>
                          setItemForm({
                            ...itemForm,
                            progress_total: event.target.value
                              ? Number(event.target.value)
                              : null,
                          })
                        }
                        className="form-input"
                        placeholder="Ex.: 350"
                      />
                    </FormField>

                    <FormField label="Página atual">
                      <input
                        type="number"
                        min="0"
                        value={itemForm.progress_current ?? 0}
                        onChange={(event) =>
                          setItemForm({
                            ...itemForm,
                            progress_current: Number(event.target.value),
                          })
                        }
                        className="form-input"
                        placeholder="Ex.: 45"
                      />
                    </FormField>
                  </div>

                  <p className="mt-2 text-xs text-slate-500">
                    Depois você poderá registrar cada sessão de leitura no diário
                    do livro.
                  </p>
                </div>
              </>
            )}

            {/* FILMES */}
            {itemForm.media_type === "filme" && (
              <>
                <FormField label="Diretor">
                  <input
                    value={itemForm.creator ?? ""}
                    onChange={(event) =>
                      setItemForm({ ...itemForm, creator: event.target.value })
                    }
                    className="form-input"
                    placeholder="Ex.: Christopher Nolan"
                  />
                </FormField>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Ano de lançamento">
                    <input
                      type="number"
                      min="1888"
                      max="2200"
                      value={itemForm.release_year ?? ""}
                      onChange={(event) =>
                        setItemForm({
                          ...itemForm,
                          release_year: event.target.value
                            ? Number(event.target.value)
                            : null,
                        })
                      }
                      className="form-input"
                      placeholder="Ex.: 2024"
                    />
                  </FormField>

                  <FormField label="Duração (minutos)">
                    <input
                      type="number"
                      min="1"
                      value={itemForm.duration_minutes ?? ""}
                      onChange={(event) =>
                        setItemForm({
                          ...itemForm,
                          duration_minutes: event.target.value
                            ? Number(event.target.value)
                            : null,
                        })
                      }
                      className="form-input"
                      placeholder="Ex.: 148"
                    />
                  </FormField>
                </div>

                <FormField label="Gêneros">
                  <GenreTagInput
                    value={itemForm.genres ?? []}
                    onChange={(genres) =>
                      setItemForm({ ...itemForm, genres })
                    }
                  />
                </FormField>

                {/* INFORMAÇÕES DA SAGA */}
                <div className="space-y-3 rounded-xl border border-violet-500/20 bg-violet-500/[0.04] p-4">
                  <div>
                    <h4 className="text-sm font-semibold text-white">
                      Saga ou franquia
                    </h4>
                    <p className="mt-1 text-xs text-slate-400">
                      Preencha somente se o filme fizer parte de uma sequência.
                    </p>
                  </div>

                  <FormField label="Nome da saga / franquia">
                    <input
                      value={itemForm.franchise_name ?? ""}
                      onChange={(event) =>
                        setItemForm({
                          ...itemForm,
                          franchise_name: event.target.value,
                        })
                      }
                      className="form-input"
                      placeholder="Ex.: Harry Potter"
                    />
                  </FormField>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormField label="Posição na saga">
                      <input
                        type="number"
                        min="1"
                        value={itemForm.franchise_position ?? ""}
                        onChange={(event) =>
                          setItemForm({
                            ...itemForm,
                            franchise_position: event.target.value
                              ? Number(event.target.value)
                              : null,
                          })
                        }
                        className="form-input"
                        placeholder="Ex.: 1"
                      />
                    </FormField>

                    <FormField label="Total de filmes">
                      <input
                        type="number"
                        min="1"
                        value={itemForm.franchise_total ?? ""}
                        onChange={(event) =>
                          setItemForm({
                            ...itemForm,
                            franchise_total: event.target.value
                              ? Number(event.target.value)
                              : null,
                          })
                        }
                        className="form-input"
                        placeholder="Ex.: 8"
                      />
                    </FormField>
                  </div>

                  <p className="text-xs text-slate-500">
                    Exemplo: Harry Potter — filme 1 de 8. Você poderá cadastrar
                    os outros filmes com o mesmo nome de franquia.
                  </p>
                </div>
              </>
            )}

            {/* OUTRAS MÍDIAS: CAMPOS GENÉRICOS INICIAIS */}
            {(itemForm.media_type === "serie" ||
              itemForm.media_type === "anime" ||
              itemForm.media_type === "manga_hq") && (
              <>
                <FormField
                  label={
                    itemForm.media_type === "serie"
                      ? "Criador ou produtora"
                      : itemForm.media_type === "anime"
                        ? "Estúdio ou criador"
                        : "Criador ou autor"
                  }
                >
                  <input
                    value={itemForm.creator ?? ""}
                    onChange={(event) =>
                      setItemForm({ ...itemForm, creator: event.target.value })
                    }
                    className="form-input"
                    placeholder="Nome do responsável"
                  />
                </FormField>

                {(itemForm.media_type === "serie" ||
                  itemForm.media_type === "anime") && (
                  <FormField label="Gêneros">
                    <GenreTagInput
                      value={itemForm.genres ?? []}
                      onChange={(genres) =>
                        setItemForm({ ...itemForm, genres })
                      }
                    />
                  </FormField>
                )}
              </>
            )}

            {/* CAPA */}
            <FormField label="URL da capa ou pôster (opcional)">
              <input
                type="url"
                value={itemForm.cover_url ?? ""}
                onChange={(event) =>
                  setItemForm({ ...itemForm, cover_url: event.target.value })
                }
                className="form-input"
                placeholder="https://..."
              />
            </FormField>

            {/* DESCRIÇÃO */}
            <FormField label="Descrição">
              <textarea
                rows={2}
                value={itemForm.description ?? ""}
                onChange={(event) =>
                  setItemForm({ ...itemForm, description: event.target.value })
                }
                className="form-input resize-none"
                placeholder="Uma breve descrição..."
              />
            </FormField>

            {/* DATAS */}
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Data de início">
                <input
                  type="date"
                  value={itemForm.started_at ?? ""}
                  onChange={(event) =>
                    setItemForm({
                      ...itemForm,
                      started_at: event.target.value || null,
                    })
                  }
                  className="form-input"
                />
              </FormField>

              <FormField label="Data de conclusão">
                <input
                  type="date"
                  value={itemForm.completed_at ?? ""}
                  onChange={(event) =>
                    setItemForm({
                      ...itemForm,
                      completed_at: event.target.value || null,
                    })
                  }
                  className="form-input"
                />
              </FormField>
            </div>

            {/* AVALIAÇÃO */}
            <FormField label="Avaliação (0 a 5 estrelas)">
              <input
                type="number"
                min="0"
                max="5"
                step="0.5"
                value={itemForm.rating ?? ""}
                onChange={(event) =>
                  setItemForm({
                    ...itemForm,
                    rating: event.target.value
                      ? Number(event.target.value)
                      : null,
                  })
                }
                className="form-input"
                placeholder="Ex.: 4.5"
              />
              <p className="mt-1 text-xs text-slate-500">
                Você pode usar notas intermediárias, como 3,5 ou 4,5.
              </p>
            </FormField>

            {/* ANOTAÇÕES */}
            <FormField label="Anotações pessoais">
              <textarea
                rows={3}
                value={itemForm.notes ?? ""}
                onChange={(event) =>
                  setItemForm({ ...itemForm, notes: event.target.value })
                }
                className="form-input resize-none"
                placeholder="Suas impressões, observações ou comentários..."
              />
            </FormField>

            {actionError && (
              <p className="rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300">
                {actionError}
              </p>
            )}

            {/* BOTÕES */}
            <div className="flex justify-end gap-2 border-t border-white/[0.07] pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2.5 text-sm text-slate-300 hover:bg-white/5"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
              >
                {saving ? "Salvando..." : "Salvar título"}
              </button>
            </div>
          </>
        )}
      </form>
    </Modal>
  );
}
