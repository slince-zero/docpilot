/**
 * 本地向量模型：用 transformers.js 在 Node 里直接跑 ONNX 模型，无需 API Key。
 * 首次调用会下载模型到仓库根目录的 .cache/models，之后离线可用。
 */
import { env as hf, pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers';
import { env, ROOT_DIR } from '../env';

let extractor: Promise<FeatureExtractionPipeline> | undefined;

function getExtractor() {
  if (!extractor) {
    hf.cacheDir = `${ROOT_DIR}.cache/models`;
    if (env.HF_REMOTE_HOST) {
      hf.remoteHost = env.HF_REMOTE_HOST.endsWith('/') ? env.HF_REMOTE_HOST : `${env.HF_REMOTE_HOST}/`;
    }
    console.log(`🧠 加载本地向量模型 ${env.EMBEDDING_MODEL}（首次运行需要下载，请稍候）…`);
    extractor = (
      pipeline('feature-extraction', env.EMBEDDING_MODEL, { dtype: 'fp32' }) as Promise<FeatureExtractionPipeline>
    ).catch((err: unknown) => {
      extractor = undefined; // 下载失败时允许下次重试
      throw err;
    });
  }
  return extractor;
}

export async function localEmbed(texts: string[]): Promise<number[][]> {
  const model = await getExtractor();
  const output = await model(texts, { pooling: env.EMBEDDING_POOLING, normalize: true });
  return output.tolist() as number[][];
}
