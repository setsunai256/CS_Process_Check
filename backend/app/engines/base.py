from abc import ABC, abstractmethod
from typing import Any, Dict, List

class TaskEngine(ABC):

    @abstractmethod
    def generate_variant(self) -> Dict[str, Any]:
        pass

    @abstractmethod
    def get_steps(self, variant: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Возвращает ПОЛНЫЕ шаги с правильными ответами (ТОЛЬКО ДЛЯ СЕРВЕРА)"""
        pass

    def get_steps_metadata(self, variant: Dict[str, Any]) -> List[str]:
        """Возвращает описания шагов для фронтенда (БЕЗ правильных ответов)"""
        # Базовая реализация, можно переопределить в наследниках
        return [f"Шаг {i+1}" for i in range(len(self.get_steps(variant)))]

    @abstractmethod
    def validate_step(self, expected_steps: List[Dict], step_index: int, answer: Dict[str, Any]) -> Dict[str, Any]:
        pass