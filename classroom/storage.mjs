import { emptyState, restoreState } from './model.mjs';

const databaseName = 'hoon-classroom-v1';
const storeName = 'classroom';
const recordKey = 'current';

function storageError(error) {
  if (error?.name === 'QuotaExceededError') {
    return new Error('브라우저 저장 공간이 부족합니다. 공간을 확보한 뒤 다시 저장해 주세요.');
  }
  return new Error('이 브라우저의 저장소에 접근할 수 없습니다. 사이트 데이터 설정을 확인해 주세요.');
}

async function openDatabase() {
  return new Promise((resolve, reject) => {
    let request;
    try {
      request = indexedDB.open(databaseName, 1);
    } catch (error) {
      reject(storageError(error));
      return;
    }
    let blocked = false;
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onblocked = () => {
      blocked = true;
      reject(new Error('다른 탭에서 Hoon을 닫고 다시 시도해 주세요.'));
    };
    request.onerror = () => reject(storageError(request.error));
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) {
        db.close();
        return;
      }
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

// Read and compare the revision within the same IndexedDB transaction as the write.
async function accessClassroom(mode, operation) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      const read = store.get(recordKey);
      let result;
      let failure;
      read.onsuccess = () => {
        try {
          result = operation(read.result, store);
        } catch (error) {
          failure = error;
          transaction.abort();
        }
      };
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(failure ?? storageError(transaction.error));
    });
  } finally {
    db.close();
  }
}

function revisionOf(record) {
  if (record === undefined) return 0;
  if (!record || !Number.isSafeInteger(record.revision) || record.revision < 1) {
    throw new Error('저장 기록의 버전을 확인할 수 없습니다. 기존 기록을 보존했습니다.');
  }
  return record.revision;
}

export function loadClassroom() {
  return accessClassroom('readonly', record => ({
    revision: revisionOf(record),
    state: record === undefined ? emptyState() : restoreState(JSON.stringify(record.state)),
  }));
}

export async function saveClassroom(nextState, expectedRevision) {
  const state = restoreState(JSON.stringify(nextState));
  return accessClassroom('readwrite', (record, store) => {
    if (revisionOf(record) !== expectedRevision) {
      throw new Error('다른 탭에서 기록을 먼저 저장했습니다. 작성 중인 내용을 복사한 뒤 최신 기록을 불러와 주세요.');
    }
    const revision = expectedRevision + 1;
    store.put({ state, revision }, recordKey);
    return revision;
  });
}
