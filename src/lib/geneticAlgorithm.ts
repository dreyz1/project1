import { Teacher, Subject, Room, Section, ScheduleEntry, TimeBlock } from '@/types';

// Types for genetic algorithm
export interface Gene {
  sectionId: string;
  subjectId: string;
  teacherId: string;
  roomId: string;
  day: string;
  timeSlotIndex: number;
}

export interface Chromosome {
  genes: Gene[];
  fitness: number;
}

export interface GeneticConfig {
  populationSize: number;
  generations: number;
  mutationRate: number;
  crossoverRate: number;
  elitismCount: number;
  tournamentSize: number;
}

export interface ScheduleInput {
  teachers: Teacher[];
  subjects: Subject[];
  rooms: Room[];
  sections: Section[];
  days: string[];
  timeSlots: string[];
  yearLevelPriority: boolean; // Prioritize 1st to 4th year scheduling
}

export interface GenerationResult {
  schedule: ScheduleEntry[];
  fitness: number;
  conflicts: ConflictInfo[];
  generation: number;
  convergenceHistory: number[];
}

export interface ConflictInfo {
  type: 'teacher' | 'room' | 'section' | 'consecutive';
  description: string;
  severity: 'high' | 'medium' | 'low';
  entries: string[];
  entryIndices?: number[];
  conflictingGenes?: [number, number];
}

export interface ResolutionSuggestion {
  conflictIndex: number;
  type: 'change_time' | 'change_room' | 'change_day' | 'swap_entries';
  description: string;
  targetEntryIndex: number;
  newValue?: {
    day?: string;
    timeSlotIndex?: number;
    roomId?: string;
  };
  confidence: number; // 0-1 score indicating likelihood of resolution
}

const DEFAULT_CONFIG: GeneticConfig = {
  populationSize: 100,
  generations: 200,
  mutationRate: 0.1,
  crossoverRate: 0.8,
  elitismCount: 5,
  tournamentSize: 5,
};

// Extract year level from section
function getYearLevel(section: Section): number {
  // First check explicit yearLevel field
  if (section.yearLevel) return section.yearLevel;
  
  // Fallback: try to extract from name (e.g., "1A" -> 1, "4B" -> 4)
  const match = section.name.match(/^(\d)/);
  if (match) return parseInt(match[1]);
  
  // Try to extract from grade field
  const gradeMatch = section.grade?.match(/(\d+)/);
  if (gradeMatch) return parseInt(gradeMatch[1]);
  
  return 1; // Default to 1st year
}

// Group sections by year level
function groupSectionsByYear(sections: Section[]): Map<number, Section[]> {
  const grouped = new Map<number, Section[]>();
  
  sections.forEach((section) => {
    const year = getYearLevel(section);
    if (!grouped.has(year)) {
      grouped.set(year, []);
    }
    grouped.get(year)!.push(section);
  });
  
  return grouped;
}

export class GeneticScheduler {
  private config: GeneticConfig;
  private input: ScheduleInput;
  private population: Chromosome[] = [];
  private bestChromosome: Chromosome | null = null;
  private convergenceHistory: number[] = [];
  private onProgress?: (progress: number, generation: number, bestFitness: number) => void;

  constructor(input: ScheduleInput, config: Partial<GeneticConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.input = input;
  }

  setProgressCallback(callback: (progress: number, generation: number, bestFitness: number) => void) {
    this.onProgress = callback;
  }

  async generate(): Promise<GenerationResult> {
    // Initialize population
    this.initializePopulation();
    
    // Safety check - if population is empty, return empty result
    if (this.population.length === 0) {
      return {
        schedule: [],
        fitness: 0,
        conflicts: [],
        generation: 0,
        convergenceHistory: [],
      };
    }
    
    // Evolution loop
    for (let gen = 0; gen < this.config.generations; gen++) {
      // Evaluate fitness for all chromosomes
      this.evaluatePopulation();
      
      // Sort by fitness (higher is better)
      this.population.sort((a, b) => b.fitness - a.fitness);
      
      // Safety check for empty population
      if (this.population.length === 0) break;
      
      // Track best chromosome
      if (!this.bestChromosome || this.population[0].fitness > this.bestChromosome.fitness) {
        this.bestChromosome = { ...this.population[0], genes: [...this.population[0].genes] };
      }
      
      this.convergenceHistory.push(this.population[0].fitness);
      
      // Report progress
      if (this.onProgress) {
        this.onProgress(
          ((gen + 1) / this.config.generations) * 100,
          gen + 1,
          this.population[0].fitness
        );
      }
      
      // Allow UI to update
      if (gen % 10 === 0) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      
      // Check for early convergence (fitness = 1 means no conflicts)
      if (this.population[0].fitness >= 0.99) {
        break;
      }
      
      // Create next generation
      this.evolve();
    }
    
    // Return best solution found
    if (!this.bestChromosome) {
      return {
        schedule: [],
        fitness: 0,
        conflicts: [],
        generation: this.convergenceHistory.length,
        convergenceHistory: this.convergenceHistory,
      };
    }
    
    return this.convertToResult(this.bestChromosome);
  }

  private initializePopulation() {
    this.population = [];
    
    // Safety check - ensure we have required data
    if (this.input.sections.length === 0 || this.input.subjects.length === 0 ||
        this.input.teachers.length === 0 || this.input.rooms.length === 0) {
      // Return empty population if no data
      return;
    }
    
    const sectionsByYear = groupSectionsByYear(this.input.sections);
    const yearLevels = Array.from(sectionsByYear.keys()).sort();
    
    for (let i = 0; i < this.config.populationSize; i++) {
      const genes: Gene[] = [];
      
      // Process year levels in order (1st year first, then 2nd, etc.) if priority is enabled
      const yearsToProcess = this.input.yearLevelPriority 
        ? yearLevels 
        : [0]; // Process all together if no priority
      
      yearsToProcess.forEach((year) => {
        const sectionsForYear = year === 0 
          ? this.input.sections 
          : (sectionsByYear.get(year) || []);
        
        sectionsForYear.forEach((section) => {
          // Get subjects for this section's department
          const sectionSubjects = this.input.subjects.filter(
            (s) => s.department === section.department
          );
          
          // Schedule each subject for the section
          sectionSubjects.forEach((subject) => {
            // Calculate number of sessions needed based on hours per week
            const sessionsNeeded = Math.ceil(subject.hoursPerWeek || 3);
            
            for (let session = 0; session < sessionsNeeded; session++) {
              try {
                const gene = this.createRandomGene(section, subject);
                genes.push(gene);
              } catch (e) {
                // Skip if gene creation fails
                console.warn('Failed to create gene:', e);
              }
            }
          });
        });
      });
      
      this.population.push({ genes, fitness: 0 });
    }
  }

  private createRandomGene(section: Section, subject: Subject): Gene {
    // Safety checks for empty arrays
    if (this.input.teachers.length === 0 || this.input.rooms.length === 0 || 
        this.input.days.length === 0 || this.input.timeSlots.length === 0) {
      throw new Error('Cannot create gene: missing required input data');
    }
    
    // Find teachers that can teach this subject (same department)
    const eligibleTeachers = this.input.teachers.filter(
      (t) => t.department === subject.department
    );
    
    let teacher;
    if (eligibleTeachers.length > 0) {
      teacher = eligibleTeachers[Math.floor(Math.random() * eligibleTeachers.length)];
    } else if (this.input.teachers.length > 0) {
      teacher = this.input.teachers[Math.floor(Math.random() * this.input.teachers.length)];
    } else {
      throw new Error('No teachers available');
    }
    
    const room = this.input.rooms[Math.floor(Math.random() * this.input.rooms.length)];
    const day = this.input.days[Math.floor(Math.random() * this.input.days.length)];
    const timeSlotIndex = Math.floor(Math.random() * this.input.timeSlots.length);
    
    return {
      sectionId: section.id,
      subjectId: subject.id,
      teacherId: teacher.id,
      roomId: room.id,
      day,
      timeSlotIndex,
    };
  }

  private evaluatePopulation() {
    this.population.forEach((chromosome) => {
      chromosome.fitness = this.calculateFitness(chromosome);
    });
  }

  private calculateFitness(chromosome: Chromosome): number {
    let conflicts = 0;
    let softConstraintViolations = 0;
    const genes = chromosome.genes;
    
    // Hard constraints (severe penalties)
    for (let i = 0; i < genes.length; i++) {
      for (let j = i + 1; j < genes.length; j++) {
        const gene1 = genes[i];
        const gene2 = genes[j];
        
        // Same day and time slot
        if (gene1.day === gene2.day && gene1.timeSlotIndex === gene2.timeSlotIndex) {
          // Teacher conflict: Same teacher can't be in two places
          if (gene1.teacherId === gene2.teacherId) {
            conflicts += 10;
          }
          
          // Room conflict: Same room can't have two classes
          if (gene1.roomId === gene2.roomId) {
            conflicts += 10;
          }
          
          // Section conflict: Same section can't have two classes
          if (gene1.sectionId === gene2.sectionId) {
            conflicts += 10;
          }
        }
      }
    }
    
    // Soft constraints (minor penalties)
    const sectionDayLoad = new Map<string, Map<string, number>>();
    
    genes.forEach((gene) => {
      const key = gene.sectionId;
      if (!sectionDayLoad.has(key)) {
        sectionDayLoad.set(key, new Map());
      }
      const dayMap = sectionDayLoad.get(key)!;
      dayMap.set(gene.day, (dayMap.get(gene.day) || 0) + 1);
    });
    
    // Penalize uneven distribution across days
    sectionDayLoad.forEach((dayMap) => {
      const loads = Array.from(dayMap.values());
      if (loads.length > 0) {
        const avg = loads.reduce((a, b) => a + b, 0) / loads.length;
        const variance = loads.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / loads.length;
        softConstraintViolations += variance * 0.5;
      }
    });
    
    // Penalize consecutive classes for teachers (teacher fatigue)
    const teacherSchedule = new Map<string, { day: string; slot: number }[]>();
    genes.forEach((gene) => {
      if (!teacherSchedule.has(gene.teacherId)) {
        teacherSchedule.set(gene.teacherId, []);
      }
      teacherSchedule.get(gene.teacherId)!.push({ day: gene.day, slot: gene.timeSlotIndex });
    });
    
    teacherSchedule.forEach((schedule) => {
      const dayGroups = new Map<string, number[]>();
      schedule.forEach(({ day, slot }) => {
        if (!dayGroups.has(day)) {
          dayGroups.set(day, []);
        }
        dayGroups.get(day)!.push(slot);
      });
      
      dayGroups.forEach((slots) => {
        slots.sort((a, b) => a - b);
        let consecutiveCount = 0;
        for (let i = 1; i < slots.length; i++) {
          if (slots[i] - slots[i - 1] === 1) {
            consecutiveCount++;
          }
        }
        if (consecutiveCount > 2) {
          softConstraintViolations += (consecutiveCount - 2) * 0.3;
        }
      });
    });
    
    // Year level priority bonus (higher years get better time slots)
    if (this.input.yearLevelPriority) {
      genes.forEach((gene) => {
        const section = this.input.sections.find((s) => s.id === gene.sectionId);
        if (section) {
          const yearLevel = getYearLevel(section);
          // 4th year should have priority for morning slots
          if (yearLevel >= 3 && gene.timeSlotIndex <= 3) {
            softConstraintViolations -= 0.1; // Bonus for upper years in morning
          }
        }
      });
    }
    
    // Calculate fitness (higher is better, max is 1)
    const totalPenalty = conflicts + softConstraintViolations;
    const fitness = 1 / (1 + totalPenalty);
    
    return fitness;
  }

  private evolve() {
    // Safety check
    if (this.population.length === 0) return;
    
    const newPopulation: Chromosome[] = [];
    
    // Elitism: Keep best chromosomes
    const elitismCount = Math.min(this.config.elitismCount, this.population.length);
    for (let i = 0; i < elitismCount; i++) {
      newPopulation.push({ ...this.population[i], genes: [...this.population[i].genes] });
    }
    
    // Fill rest of population
    while (newPopulation.length < this.config.populationSize) {
      // Selection
      const parent1 = this.tournamentSelection();
      const parent2 = this.tournamentSelection();
      
      if (!parent1 || !parent2) break;
      
      // Crossover
      let offspring: Chromosome;
      if (Math.random() < this.config.crossoverRate) {
        offspring = this.crossover(parent1, parent2);
      } else {
        offspring = { ...parent1, genes: [...parent1.genes] };
      }
      
      // Mutation
      if (Math.random() < this.config.mutationRate) {
        this.mutate(offspring);
      }
      
      newPopulation.push(offspring);
    }
    
    this.population = newPopulation;
  }

  private tournamentSelection(): Chromosome | null {
    if (this.population.length === 0) return null;
    
    const tournament: Chromosome[] = [];
    const tournamentSize = Math.min(this.config.tournamentSize, this.population.length);
    
    for (let i = 0; i < tournamentSize; i++) {
      const randomIndex = Math.floor(Math.random() * this.population.length);
      tournament.push(this.population[randomIndex]);
    }
    
    tournament.sort((a, b) => b.fitness - a.fitness);
    return tournament[0] || null;
  }

  private crossover(parent1: Chromosome, parent2: Chromosome): Chromosome {
    // Two-point crossover
    const genes: Gene[] = [];
    const minLength = Math.min(parent1.genes.length, parent2.genes.length);
    
    if (minLength < 2) {
      return { genes: [...parent1.genes], fitness: 0 };
    }
    
    const point1 = Math.floor(Math.random() * (minLength - 1));
    const point2 = Math.floor(Math.random() * (minLength - point1)) + point1 + 1;
    
    for (let i = 0; i < parent1.genes.length; i++) {
      if (i >= point1 && i < point2 && i < parent2.genes.length) {
        genes.push({ ...parent2.genes[i] });
      } else {
        genes.push({ ...parent1.genes[i] });
      }
    }
    
    return { genes, fitness: 0 };
  }

  private mutate(chromosome: Chromosome) {
    if (chromosome.genes.length === 0) return;
    
    const geneIndex = Math.floor(Math.random() * chromosome.genes.length);
    const gene = chromosome.genes[geneIndex];
    if (!gene) return;
    
    // Randomly mutate one aspect of the gene
    const mutationType = Math.floor(Math.random() * 4);
    
    switch (mutationType) {
      case 0: // Change teacher
        if (this.input.teachers.length > 0) {
          const eligibleTeachers = this.input.teachers.filter((t) => {
            const subject = this.input.subjects.find((s) => s.id === gene.subjectId);
            return subject && t.department === subject.department;
          });
          if (eligibleTeachers.length > 0) {
            gene.teacherId = eligibleTeachers[Math.floor(Math.random() * eligibleTeachers.length)].id;
          } else {
            gene.teacherId = this.input.teachers[Math.floor(Math.random() * this.input.teachers.length)].id;
          }
        }
        break;
      case 1: // Change room
        if (this.input.rooms.length > 0) {
          gene.roomId = this.input.rooms[Math.floor(Math.random() * this.input.rooms.length)].id;
        }
        break;
      case 2: // Change day
        if (this.input.days.length > 0) {
          gene.day = this.input.days[Math.floor(Math.random() * this.input.days.length)];
        }
        break;
      case 3: // Change time slot
        if (this.input.timeSlots.length > 0) {
          gene.timeSlotIndex = Math.floor(Math.random() * this.input.timeSlots.length);
        }
        break;
    }
  }

  private convertToResult(chromosome: Chromosome): GenerationResult {
    const schedule: ScheduleEntry[] = [];
    const conflictInfos: ConflictInfo[] = [];
    
    // Safety check
    if (!chromosome || !chromosome.genes) {
      return {
        schedule: [],
        fitness: 0,
        conflicts: [],
        generation: this.convergenceHistory.length,
        convergenceHistory: this.convergenceHistory,
      };
    }
    
    // Convert genes to schedule entries
    chromosome.genes.forEach((gene, index) => {
      if (!gene || gene.timeSlotIndex >= this.input.timeSlots.length) return;
      
      const timeSlot = this.input.timeSlots[gene.timeSlotIndex];
      if (!timeSlot) return;
      
      const [startTime, endTime] = timeSlot.split('-');
      
      schedule.push({
        id: `entry-${Date.now()}-${index}`,
        teacherId: gene.teacherId,
        subjectId: gene.subjectId,
        roomId: gene.roomId,
        sectionId: gene.sectionId,
        day: gene.day,
        startTime,
        endTime,
      });
    });
    
    // Detect conflicts for reporting
    for (let i = 0; i < chromosome.genes.length; i++) {
      for (let j = i + 1; j < chromosome.genes.length; j++) {
        const gene1 = chromosome.genes[i];
        const gene2 = chromosome.genes[j];
        
        if (gene1.day === gene2.day && gene1.timeSlotIndex === gene2.timeSlotIndex) {
          const timeSlot = this.input.timeSlots[gene1.timeSlotIndex];
          
          if (gene1.teacherId === gene2.teacherId) {
            const teacher = this.input.teachers.find((t) => t.id === gene1.teacherId);
            conflictInfos.push({
              type: 'teacher',
              description: `${teacher?.name || 'Teacher'} is double-booked on ${gene1.day} at ${timeSlot}`,
              severity: 'high',
              entries: [schedule[i].id, schedule[j].id],
            });
          }
          
          if (gene1.roomId === gene2.roomId) {
            const room = this.input.rooms.find((r) => r.id === gene1.roomId);
            conflictInfos.push({
              type: 'room',
              description: `${room?.name || 'Room'} has overlapping classes on ${gene1.day} at ${timeSlot}`,
              severity: 'high',
              entries: [schedule[i].id, schedule[j].id],
            });
          }
          
          if (gene1.sectionId === gene2.sectionId) {
            const section = this.input.sections.find((s) => s.id === gene1.sectionId);
            conflictInfos.push({
              type: 'section',
              description: `${section?.name || 'Section'} has overlapping classes on ${gene1.day} at ${timeSlot}`,
              severity: 'high',
              entries: [schedule[i].id, schedule[j].id],
            });
          }
        }
      }
    }
    
    return {
      schedule,
      fitness: chromosome.fitness,
      conflicts: conflictInfos,
      generation: this.convergenceHistory.length,
      convergenceHistory: this.convergenceHistory,
    };
  }
}

// Utility function to run the genetic algorithm
export async function generateScheduleWithGA(
  input: ScheduleInput,
  config?: Partial<GeneticConfig>,
  onProgress?: (progress: number, generation: number, bestFitness: number) => void
): Promise<GenerationResult> {
  const scheduler = new GeneticScheduler(input, config);
  
  if (onProgress) {
    scheduler.setProgressCallback(onProgress);
  }
  
  return scheduler.generate();
}

// Conflict resolution utilities
export class ConflictResolver {
  private input: ScheduleInput;
  private schedule: ScheduleEntry[];
  
  constructor(input: ScheduleInput, schedule: ScheduleEntry[]) {
    this.input = input;
    this.schedule = schedule;
  }

  // Detect all conflicts in the current schedule
  detectConflicts(): ConflictInfo[] {
    const conflicts: ConflictInfo[] = [];
    
    for (let i = 0; i < this.schedule.length; i++) {
      for (let j = i + 1; j < this.schedule.length; j++) {
        const entry1 = this.schedule[i];
        const entry2 = this.schedule[j];
        
        if (entry1.day === entry2.day && entry1.startTime === entry2.startTime) {
          // Teacher conflict
          if (entry1.teacherId === entry2.teacherId) {
            const teacher = this.input.teachers.find(t => t.id === entry1.teacherId);
            conflicts.push({
              type: 'teacher',
              description: `${teacher?.name || 'Teacher'} is double-booked on ${entry1.day} at ${entry1.startTime}`,
              severity: 'high',
              entries: [entry1.id, entry2.id],
              entryIndices: [i, j],
              conflictingGenes: [i, j],
            });
          }
          
          // Room conflict
          if (entry1.roomId === entry2.roomId) {
            const room = this.input.rooms.find(r => r.id === entry1.roomId);
            conflicts.push({
              type: 'room',
              description: `${room?.name || 'Room'} has overlapping classes on ${entry1.day} at ${entry1.startTime}`,
              severity: 'high',
              entries: [entry1.id, entry2.id],
              entryIndices: [i, j],
              conflictingGenes: [i, j],
            });
          }
          
          // Section conflict
          if (entry1.sectionId === entry2.sectionId) {
            const section = this.input.sections.find(s => s.id === entry1.sectionId);
            conflicts.push({
              type: 'section',
              description: `${section?.name || 'Section'} has overlapping classes on ${entry1.day} at ${entry1.startTime}`,
              severity: 'high',
              entries: [entry1.id, entry2.id],
              entryIndices: [i, j],
              conflictingGenes: [i, j],
            });
          }
        }
      }
    }
    
    return conflicts;
  }

  // Generate resolution suggestions for a specific conflict
  generateSuggestions(conflict: ConflictInfo): ResolutionSuggestion[] {
    const suggestions: ResolutionSuggestion[] = [];
    
    if (!conflict.entryIndices || conflict.entryIndices.length < 2) return suggestions;
    
    const [idx1, idx2] = conflict.entryIndices;
    const entry1 = this.schedule[idx1];
    const entry2 = this.schedule[idx2];
    
    // For each conflict type, generate appropriate suggestions
    if (conflict.type === 'teacher') {
      // Suggest changing time slot for one of the entries
      const alternativeSlots = this.findAvailableTimeSlots(entry2.teacherId, 'teacher');
      alternativeSlots.forEach((slot, i) => {
        suggestions.push({
          conflictIndex: 0,
          type: 'change_time',
          description: `Move class to ${slot.day} at ${slot.startTime}`,
          targetEntryIndex: idx2,
          newValue: { day: slot.day, timeSlotIndex: this.getTimeSlotIndex(slot.startTime) },
          confidence: 0.9 - (i * 0.1),
        });
      });
    }
    
    if (conflict.type === 'room') {
      // Suggest changing room
      const alternativeRooms = this.findAvailableRooms(entry2.day, entry2.startTime);
      alternativeRooms.forEach((room, i) => {
        suggestions.push({
          conflictIndex: 0,
          type: 'change_room',
          description: `Move to ${room.name} (capacity: ${room.capacity || 'N/A'})`,
          targetEntryIndex: idx2,
          newValue: { roomId: room.id },
          confidence: 0.85 - (i * 0.1),
        });
      });
      
      // Also suggest changing time if no rooms available
      if (alternativeRooms.length === 0) {
        const alternativeSlots = this.findAvailableTimeSlots(entry2.roomId, 'room');
        alternativeSlots.forEach((slot, i) => {
          suggestions.push({
            conflictIndex: 0,
            type: 'change_time',
            description: `Move class to ${slot.day} at ${slot.startTime}`,
            targetEntryIndex: idx2,
            newValue: { day: slot.day, timeSlotIndex: this.getTimeSlotIndex(slot.startTime) },
            confidence: 0.7 - (i * 0.1),
          });
        });
      }
    }
    
    if (conflict.type === 'section') {
      // Suggest changing time slot
      const alternativeSlots = this.findAvailableTimeSlots(entry2.sectionId, 'section');
      alternativeSlots.forEach((slot, i) => {
        suggestions.push({
          conflictIndex: 0,
          type: 'change_time',
          description: `Move class to ${slot.day} at ${slot.startTime}`,
          targetEntryIndex: idx2,
          newValue: { day: slot.day, timeSlotIndex: this.getTimeSlotIndex(slot.startTime) },
          confidence: 0.9 - (i * 0.1),
        });
      });
    }
    
    return suggestions.sort((a, b) => b.confidence - a.confidence).slice(0, 5);
  }

  // Find available time slots for a given entity
  private findAvailableTimeSlots(entityId: string, entityType: 'teacher' | 'room' | 'section'): { day: string; startTime: string }[] {
    const availableSlots: { day: string; startTime: string }[] = [];
    const occupiedSlots = new Set<string>();
    
    // Mark all occupied slots for this entity
    this.schedule.forEach(entry => {
      let matches = false;
      if (entityType === 'teacher' && entry.teacherId === entityId) matches = true;
      if (entityType === 'room' && entry.roomId === entityId) matches = true;
      if (entityType === 'section' && entry.sectionId === entityId) matches = true;
      
      if (matches) {
        occupiedSlots.add(`${entry.day}-${entry.startTime}`);
      }
    });
    
    // Find free slots
    this.input.days.forEach(day => {
      this.input.timeSlots.forEach(timeSlot => {
        const startTime = timeSlot.split('-')[0];
        const key = `${day}-${startTime}`;
        if (!occupiedSlots.has(key)) {
          availableSlots.push({ day, startTime });
        }
      });
    });
    
    return availableSlots.slice(0, 10);
  }

  // Find available rooms at a specific time
  private findAvailableRooms(day: string, startTime: string): typeof this.input.rooms {
    const occupiedRoomIds = new Set<string>();
    
    this.schedule.forEach(entry => {
      if (entry.day === day && entry.startTime === startTime) {
        occupiedRoomIds.add(entry.roomId);
      }
    });
    
    return this.input.rooms.filter(room => !occupiedRoomIds.has(room.id));
  }

  private getTimeSlotIndex(startTime: string): number {
    return this.input.timeSlots.findIndex(slot => slot.startsWith(startTime));
  }

  // Apply a resolution suggestion to the schedule
  applySuggestion(suggestion: ResolutionSuggestion): ScheduleEntry[] {
    const newSchedule = [...this.schedule];
    const entry = { ...newSchedule[suggestion.targetEntryIndex] };
    
    if (suggestion.newValue?.day) {
      entry.day = suggestion.newValue.day;
    }
    if (suggestion.newValue?.timeSlotIndex !== undefined) {
      const timeSlot = this.input.timeSlots[suggestion.newValue.timeSlotIndex];
      if (timeSlot) {
        const [startTime, endTime] = timeSlot.split('-');
        entry.startTime = startTime;
        entry.endTime = endTime;
      }
    }
    if (suggestion.newValue?.roomId) {
      entry.roomId = suggestion.newValue.roomId;
    }
    
    newSchedule[suggestion.targetEntryIndex] = entry;
    return newSchedule;
  }

  // Auto-resolve all conflicts intelligently
  autoResolveAll(): { schedule: ScheduleEntry[]; resolvedCount: number; remainingConflicts: ConflictInfo[] } {
    let currentSchedule = [...this.schedule];
    let resolvedCount = 0;
    let iterations = 0;
    const maxIterations = 100;
    
    while (iterations < maxIterations) {
      iterations++;
      const resolver = new ConflictResolver(this.input, currentSchedule);
      const conflicts = resolver.detectConflicts();
      
      if (conflicts.length === 0) break;
      
      // Try to resolve the first conflict
      const conflict = conflicts[0];
      const suggestions = resolver.generateSuggestions(conflict);
      
      if (suggestions.length === 0) {
        // Can't resolve this conflict, try the next one
        continue;
      }
      
      // Apply the best suggestion
      const bestSuggestion = suggestions[0];
      const newSchedule = resolver.applySuggestion(bestSuggestion);
      
      // Check if the suggestion actually resolved the conflict
      const newResolver = new ConflictResolver(this.input, newSchedule);
      const newConflicts = newResolver.detectConflicts();
      
      if (newConflicts.length < conflicts.length) {
        currentSchedule = newSchedule;
        resolvedCount++;
      } else {
        // This suggestion didn't help, try the next one
        for (let i = 1; i < suggestions.length; i++) {
          const altSuggestion = suggestions[i];
          const altSchedule = resolver.applySuggestion(altSuggestion);
          const altResolver = new ConflictResolver(this.input, altSchedule);
          const altConflicts = altResolver.detectConflicts();
          
          if (altConflicts.length < conflicts.length) {
            currentSchedule = altSchedule;
            resolvedCount++;
            break;
          }
        }
      }
    }
    
    const finalResolver = new ConflictResolver(this.input, currentSchedule);
    const remainingConflicts = finalResolver.detectConflicts();
    
    return {
      schedule: currentSchedule,
      resolvedCount,
      remainingConflicts,
    };
  }
}

// Export function to auto-resolve conflicts in a schedule
export function autoResolveConflicts(
  input: ScheduleInput,
  schedule: ScheduleEntry[]
): { schedule: ScheduleEntry[]; resolvedCount: number; remainingConflicts: ConflictInfo[] } {
  const resolver = new ConflictResolver(input, schedule);
  return resolver.autoResolveAll();
}

// Export function to get suggestions for a specific conflict
export function getConflictSuggestions(
  input: ScheduleInput,
  schedule: ScheduleEntry[],
  conflict: ConflictInfo
): ResolutionSuggestion[] {
  const resolver = new ConflictResolver(input, schedule);
  return resolver.generateSuggestions(conflict);
}
